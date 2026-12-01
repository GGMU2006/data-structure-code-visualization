/**
 * Python 子进程执行器。
 *
 * 负责：
 * 1. 把用户源码写到系统临时目录（`%TEMP%/codeverse-py-<rand>/`）；
 * 2. 生成 job.json（文件清单、stdin、预算）；
 * 3. 以 `python.exe -X utf8 -u tracer.py job.json` 启动追踪器；
 * 4. 逐行解析 `@@CV@@` NDJSON，组装 Step 列表；
 * 5. 硬超时 kill、异常退出兜底、清理临时目录。
 *
 * 该模块对上层承诺：除编程错误外不抛异常，所有失败都变成 RunnerOutcome.error。
 */

import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Step, TraceError } from '../../shared/trace';
import {
  PROTOCOL_VERSION,
  parseProtocolLine,
  type DoneMessage,
  type HelloMessage,
} from './protocol';
import { toStep } from './valueMap';
import type { PyFileInput, RunPythonLimits, RunPythonOptions } from './index';

/** 硬超时相对软预算的宽限（Python 侧到点会先自行收尾） */
const HARD_KILL_GRACE_MS = 2500;
/** 协议流保护上限，避免异常情况把主进程内存打满 */
const MAX_PROTOCOL_BYTES = 128 * 1024 * 1024;
const MAX_STDERR_BYTES = 16 * 1024;

export const DEFAULT_PY_LIMITS: Required<RunPythonLimits> = {
  maxTraceSteps: 4000,
  maxExecSteps: 200000,
  maxDepth: 300,
  maxObjects: 3000,
  maxOutputBytes: 1_000_000,
  timeMs: 6000,
};

export interface ResolvedPythonRuntime {
  python: string;
  tracer: string;
}

export interface RunnerOutcome {
  steps: Step[];
  entryId: string;
  error?: TraceError;
  truncated: boolean;
  limitsHit?: string;
  pythonVersion?: string;
  stderr: string;
  timedOut: boolean;
}

export function normalizeLimits(input?: RunPythonLimits): Required<RunPythonLimits> {
  const limits = { ...DEFAULT_PY_LIMITS };
  if (!input || typeof input !== 'object') return limits;
  for (const key of Object.keys(DEFAULT_PY_LIMITS) as Array<keyof RunPythonLimits>) {
    const value = input[key];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
      limits[key] = Math.trunc(value);
    }
  }
  return limits;
}

interface PreparedFile {
  id: string;
  logicalPath: string;
  relPath: string;
  source: string;
  absPath: string;
}

interface PreparedRun {
  files: PreparedFile[];
  entry: PreparedFile;
}

interface ProcessResult {
  steps: Step[];
  done?: DoneMessage;
  hello?: HelloMessage;
  stderr: string;
  noise: string[];
  timedOut: boolean;
  protocolOverflow: boolean;
  spawnError?: Error;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
}

/** 把调用方路径收敛为临时目录内的安全相对路径（不允许 .. 与绝对路径逃逸） */
function sanitizeRelativePath(raw: string, fallback: string): string {
  const normalized = String(raw ?? '')
    .replace(/\\/g, '/')
    .replace(/^[a-zA-Z]:/, '');
  const parts: string[] = [];
  for (const part of normalized.split('/')) {
    const trimmed = part.trim();
    if (!trimmed || trimmed === '.' || trimmed === '..') continue;
    parts.push(trimmed.replace(/[<>:"|?*\u0000-\u001f]/g, '_'));
  }
  if (parts.length === 0) {
    const fallbackParts = String(fallback || 'main.py')
      .replace(/\\/g, '/')
      .split('/')
      .filter((part) => part && part !== '.' && part !== '..')
      .map((part) => part.replace(/[<>:"|?*\u0000-\u001f]/g, '_'));
    parts.push(...(fallbackParts.length > 0 ? fallbackParts : ['main.py']));
  }
  return parts.join('/');
}

/** Windows 文件名大小写不敏感：同名时追加 _2、_3 … */
function uniqueRelativePath(relPath: string, used: Set<string>): string {
  if (!used.has(relPath.toLowerCase())) {
    used.add(relPath.toLowerCase());
    return relPath;
  }
  const ext = path.posix.extname(relPath);
  const base = ext ? relPath.slice(0, -ext.length) : relPath;
  let index = 2;
  let candidate = `${base}_${index}${ext}`;
  while (used.has(candidate.toLowerCase())) {
    index += 1;
    candidate = `${base}_${index}${ext}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function prepareRun(options: RunPythonOptions): PreparedRun | null {
  const rawFiles = Array.isArray(options?.files) ? options.files : [];
  const usable = rawFiles.filter((file): file is PyFileInput => Boolean(file) && typeof file === 'object');
  if (usable.length === 0) return null;
  const used = new Set<string>();
  const files: PreparedFile[] = usable.map((file, index) => {
    const id = typeof file.id === 'string' && file.id ? file.id : `file_${index}.py`;
    const logicalPath = typeof file.path === 'string' && file.path ? file.path : id;
    const relPath = uniqueRelativePath(
      sanitizeRelativePath(logicalPath, id || `file_${index}.py`),
      used,
    );
    const source = typeof file.source === 'string' ? file.source : '';
    return { id, logicalPath, relPath, source, absPath: '' };
  });
  const wanted = typeof options.entry === 'string' && options.entry ? options.entry : '';
  const entry =
    (wanted ? files.find((file) => file.id === wanted) : undefined) ??
    (wanted ? files.find((file) => file.logicalPath === wanted) : undefined) ??
    files[0];
  return { files, entry };
}

/** Python 需要的最小环境变量集合；刻意不继承 PYTHONPATH/PYTHONHOME */
function buildPythonEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    PYTHONIOENCODING: 'utf-8',
    PYTHONUTF8: '1',
    PYTHONDONTWRITEBYTECODE: '1',
    PYTHONHASHSEED: '0',
    PYTHONUNBUFFERED: '1',
    PYTHONNOUSERSITE: '1',
  };
  const keep = [
    'SYSTEMROOT',
    'WINDIR',
    'TEMP',
    'TMP',
    'PATH',
    'USERPROFILE',
    'HOMEDRIVE',
    'HOMEPATH',
    'COMSPEC',
    'PATHEXT',
    'PROCESSOR_ARCHITECTURE',
    'NUMBER_OF_PROCESSORS',
    'OS',
  ];
  for (const key of keep) {
    const value = process.env[key];
    if (value) env[key] = value;
  }
  return env;
}

function truncateText(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

function syntheticStep(entryId: string, line: number, kind: Step['kind'], out?: string): Step {
  const step: Step = {
    i: 0,
    file: entryId,
    line: Math.max(1, Math.trunc(line)),
    kind,
    frames: [
      {
        depth: 0,
        fn: '<module>',
        line: Math.max(1, Math.trunc(line)),
        file: entryId,
        vars: [],
      },
    ],
    dirty: [],
    removed: [],
  };
  if (out) step.out = out;
  return step;
}

function runProcess(
  python: string,
  tracer: string,
  jobPath: string,
  cwd: string,
  timeLimitMs: number,
): Promise<ProcessResult> {
  return new Promise((resolve) => {
    const steps: Step[] = [];
    const noise: string[] = [];
    let done: DoneMessage | undefined;
    let hello: HelloMessage | undefined;
    let stderr = '';
    let buffer = '';
    let receivedBytes = 0;
    let timedOut = false;
    let protocolOverflow = false;
    let spawnError: Error | undefined;
    let exitCode: number | null = null;
    let signal: NodeJS.Signals | null = null;
    let settled = false;
    let hardTimer: NodeJS.Timeout | undefined;
    let killFallback: NodeJS.Timeout | undefined;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (hardTimer) clearTimeout(hardTimer);
      if (killFallback) clearTimeout(killFallback);
      if (buffer.trim()) {
        handleLine(buffer.trim());
        buffer = '';
      }
      resolve({
        steps,
        done,
        hello,
        stderr,
        noise,
        timedOut,
        protocolOverflow,
        spawnError,
        exitCode,
        signal,
      });
    };

    const handleLine = (line: string) => {
      if (!line) return;
      const message = parseProtocolLine(line);
      if (!message) {
        if (noise.length < 3) noise.push(line.slice(0, 200));
        return;
      }
      if (message.type === 'hello') {
        hello = message;
        return;
      }
      if (message.type === 'step') {
        try {
          steps.push(toStep(message, steps.length));
        } catch {
          // 单条损坏的步直接丢弃，不能让整条轨迹失败
        }
        return;
      }
      done = message;
    };

    const consume = (chunk: string) => {
      if (protocolOverflow) return;
      receivedBytes += Buffer.byteLength(chunk, 'utf8');
      if (receivedBytes > MAX_PROTOCOL_BYTES) {
        protocolOverflow = true;
        try {
          child?.kill('SIGKILL');
        } catch {
          // 忽略：进程已退出
        }
        return;
      }
      buffer += chunk;
      let index = buffer.indexOf('\n');
      while (index >= 0) {
        const line = buffer.slice(0, index).replace(/\r$/, '');
        buffer = buffer.slice(index + 1);
        handleLine(line);
        index = buffer.indexOf('\n');
      }
    };

    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(python, ['-X', 'utf8', '-u', tracer, jobPath], {
        cwd,
        env: buildPythonEnv(),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      spawnError = error instanceof Error ? error : new Error(String(error));
      finish();
      return;
    }

    child.stdout?.setEncoding('utf8');
    child.stdout?.on('data', (chunk: string | Buffer) => {
      consume(typeof chunk === 'string' ? chunk : chunk.toString('utf8'));
    });
    child.stderr?.setEncoding('utf8');
    child.stderr?.on('data', (chunk: string | Buffer) => {
      stderr += typeof chunk === 'string' ? chunk : chunk.toString('utf8');
      if (stderr.length > MAX_STDERR_BYTES) stderr = stderr.slice(-MAX_STDERR_BYTES);
    });
    child.on('error', (error) => {
      spawnError = error;
      finish();
    });
    child.on('close', (code, signalName) => {
      exitCode = code;
      signal = signalName;
      finish();
    });

    hardTimer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch {
        // 忽略：进程已退出
      }
      killFallback = setTimeout(finish, 1500);
    }, Math.max(1000, timeLimitMs + HARD_KILL_GRACE_MS));
  });
}

function buildOutcome(
  prepared: PreparedRun,
  result: ProcessResult,
  limits: Required<RunPythonLimits>,
): RunnerOutcome {
  const entryId = prepared.entry.id;
  const steps = result.steps;
  const done = result.done;
  const fallbackLine = steps.length > 0 ? steps[steps.length - 1].line : 1;
  let error: TraceError | undefined;
  let truncated = Boolean(done?.truncated);
  let limitsHit = done?.limitsHit ?? undefined;

  if (done?.error && done.error.message) {
    error = {
      file: done.error.file || entryId,
      line: Math.max(1, Math.trunc(done.error.line ?? 1)),
      message: done.error.message,
      hint: done.error.hint,
    };
  } else if (result.spawnError) {
    error = {
      file: entryId,
      line: 1,
      message: `无法启动 Python 运行时：${result.spawnError.message}`,
      hint: '请先运行 node scripts/fetch-python.mjs 下载 CPython 3.12.10（约 11 MB）。',
    };
  } else if (!done) {
    truncated = truncated || result.timedOut || result.protocolOverflow;
    if (result.timedOut) {
      limitsHit = limitsHit ?? 'time';
      error = {
        file: entryId,
        line: fallbackLine,
        message: `执行超过时间上限（${limits.timeMs} ms），已强制停止`,
        hint: '请检查是否存在死循环，或减小输入规模；也可以适当提高 limits.timeMs。',
      };
    } else if (result.protocolOverflow) {
      limitsHit = limitsHit ?? 'protocol';
      error = {
        file: entryId,
        line: fallbackLine,
        message: '轨迹数据量过大，已停止接收',
        hint: '请缩小数据规模，或降低 limits.maxTraceSteps / limits.maxObjects。',
      };
    } else if (result.exitCode === 0 && !result.stderr.trim() && steps.length > 0) {
      // 用户代码调用 os._exit(0) 直接结束：没有 done，但按正常结束补一个 end 步
      const last = steps[steps.length - 1];
      steps.push({
        i: steps.length,
        file: last.file,
        line: last.line,
        kind: 'end',
        frames: last.frames,
        dirty: [],
        removed: [],
      });
    } else {
      const detail = truncateText(result.stderr.trim() || result.noise[0] || '无更多信息', 300);
      error = {
        file: entryId,
        line: fallbackLine,
        message: 'Python 追踪器异常退出',
        hint: `请重试；若持续失败请反馈以下日志：${detail}`,
      };
    }
  } else if (result.exitCode !== null && result.exitCode !== 0) {
    const detail = truncateText(result.stderr.trim() || '无更多信息', 200);
    error = {
      file: entryId,
      line: fallbackLine,
      message: `Python 进程异常退出（退出码 ${result.exitCode}）`,
      hint: `请重试；若持续失败请反馈以下日志：${detail}`,
    };
  }

  // done 的尾部输出挂到最后一步，保证 outputAt 的累计仍是完整输出
  if (done?.out) {
    if (steps.length > 0) {
      const last = steps[steps.length - 1];
      last.out = `${last.out ?? ''}${done.out}`;
    } else {
      steps.push(syntheticStep(entryId, error?.line ?? 1, error ? 'error' : 'end', done.out));
    }
  }
  if (steps.length === 0) {
    steps.push(syntheticStep(entryId, error?.line ?? 1, error ? 'error' : 'end'));
  }

  return {
    steps,
    entryId,
    error,
    truncated,
    limitsHit,
    pythonVersion: result.hello?.python,
    stderr: result.stderr,
    timedOut: result.timedOut,
  };
}

/**
 * 执行一段 Python 代码并返回原始轨迹片段。
 * 上层（index.ts）负责补 meta/stats/指令解释；这里只保证「总能返回结果」。
 */
export async function executePython(
  options: RunPythonOptions,
  runtime: ResolvedPythonRuntime,
): Promise<RunnerOutcome> {
  const limits = normalizeLimits(options?.limits);
  const prepared = prepareRun(options ?? ({} as RunPythonOptions));
  if (!prepared) {
    const entryId =
      typeof options?.files?.[0]?.id === 'string' && options.files[0].id
        ? options.files[0].id
        : 'main.py';
    const steps = [syntheticStep(entryId, 1, 'error')];
    return {
      steps,
      entryId,
      error: {
        file: entryId,
        line: 1,
        message: '没有可执行的 Python 文件',
        hint: '请至少提供一个 .py 源文件（files 不能为空）。',
      },
      truncated: false,
      stderr: '',
      timedOut: false,
    };
  }

  let tempDir = '';
  try {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeverse-py-'));
    for (const file of prepared.files) {
      const absPath = path.join(tempDir, ...file.relPath.split('/'));
      await fs.mkdir(path.dirname(absPath), { recursive: true });
      await fs.writeFile(absPath, file.source, 'utf8');
      file.absPath = absPath;
    }
    const jobPath = path.join(tempDir, 'job.json');
    const job = {
      protocol: PROTOCOL_VERSION,
      entryId: prepared.entry.id,
      entryFile: prepared.entry.absPath,
      stdin: typeof options?.stdin === 'string' ? options.stdin : '',
      limits,
      files: prepared.files.map((file) => ({
        id: file.id,
        path: file.relPath,
        file: file.absPath,
      })),
    };
    await fs.writeFile(jobPath, JSON.stringify(job), 'utf8');
    const result = await runProcess(runtime.python, runtime.tracer, jobPath, tempDir, limits.timeMs);
    return buildOutcome(prepared, result, limits);
  } catch (error) {
    const entryId = prepared.entry.id;
    const message = error instanceof Error ? error.message : String(error);
    return {
      steps: [syntheticStep(entryId, 1, 'error')],
      entryId,
      error: {
        file: entryId,
        line: 1,
        message: `Python 执行器内部错误：${message}`,
        hint: '请检查临时目录是否可写，或重新运行。',
      },
      truncated: false,
      stderr: '',
      timedOut: false,
    };
  } finally {
    if (tempDir) {
      await fs
        .rm(tempDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 })
        .catch(() => undefined);
    }
  }
}
