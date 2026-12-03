/**
 * CodeVerse Python 代码执行追踪引擎（公开入口）。
 *
 * 设计：真正的执行发生在 CPython 3.12 子进程里（tracer.py），
 * TypeScript 侧只负责准备源码/预算、逐行解析协议、补上指令注释与统计。
 * 这样既能完整支持 Python 语义，又不会让第三方代码跑在主进程里。
 *
 * 典型用法：
 *   const trace = await runPython({
 *     files: [{ id: 'main.py', path: 'main.py', source: code }],
 *     stdin: '3\n4\n',
 *     limits: { timeMs: 6000 },
 *   });
 *
 * runPython 永不抛异常：Python 缺失、语法错误、运行时异常、超时、预算截断
 * 都会变成 trace.error（中文 hint）并返回（可能不完整的）轨迹。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Explain,
  ExplainKind,
  Obj,
  Step,
  Trace,
  TraceError,
  TraceFileInfo,
} from '../../shared/trace';
import { computeStats } from '../../shared/trace';
import { parseDirectives } from '../../shared/directives';
import { executePython } from './runner';

export interface PyFileInput {
  id: string;
  path: string;
  source: string;
}

export interface RunPythonLimits {
  maxTraceSteps?: number;
  maxExecSteps?: number;
  maxDepth?: number;
  maxObjects?: number;
  maxOutputBytes?: number;
  timeMs?: number;
}

export interface RunPythonOptions {
  files: PyFileInput[];
  entry?: string;
  stdin?: string;
  limits?: RunPythonLimits;
  /** python.exe 绝对路径；缺省用 resolvePythonRuntime('vendor/python') */
  pythonPath?: string;
}

export interface ResolvedPythonRuntime {
  available: boolean;
  python: string;
  tracer: string;
}

/**
 * 当前模块所在目录。
 * - Electron 打包后是 CJS，`__dirname` 可用（dist/main）；
 * - vitest / ESM 下退回 `import.meta.url`；
 * - 两者都不可用时退回 cwd。
 */
function moduleDir(): string {
  try {
    if (typeof __dirname === 'string' && __dirname) return __dirname;
  } catch {
    // ESM 环境下访问 __dirname 会抛 ReferenceError，忽略即可
  }
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.cwd(), 'engine', 'pytracer');
  }
}

function defaultPythonBaseDir(): string {
  return path.resolve(moduleDir(), '..', '..', 'vendor', 'python');
}

function resolveTracerPath(pythonBaseDir: string): string {
  const candidates = [
    // 打包后 tracer.py 作为 extraResources 放在运行时目录里（resources/python/tracer.py）
    path.join(pythonBaseDir, 'tracer.py'),
    path.join(moduleDir(), 'tracer.py'),
    // 开发时运行时位于 <repo>/vendor/python，引擎位于 <repo>/engine/pytracer
    path.join(path.dirname(path.dirname(pythonBaseDir)), 'engine', 'pytracer', 'tracer.py'),
    path.resolve(process.cwd(), 'engine', 'pytracer', 'tracer.py'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

/**
 * 解析 Python 运行时位置。
 * @param baseDir 包含 python.exe 的目录；缺省为仓库内 vendor/python。
 */
export function resolvePythonRuntime(baseDir?: string): ResolvedPythonRuntime {
  const dir =
    typeof baseDir === 'string' && baseDir.trim() ? path.resolve(baseDir) : defaultPythonBaseDir();
  const candidates =
    process.platform === 'win32'
      ? [path.join(dir, 'python.exe'), path.join(dir, 'python3.exe'), path.join(dir, 'python')]
      : [
          path.join(dir, 'python3'),
          path.join(dir, 'python'),
          path.join(dir, 'bin', 'python3'),
          path.join(dir, 'bin', 'python'),
          path.join(dir, 'python.exe'),
        ];
  const python = candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
  return {
    available: fs.existsSync(python),
    python,
    tracer: resolveTracerPath(dir),
  };
}

function pickEntryId(fileInfos: TraceFileInfo[], entry?: string): string {
  if (typeof entry === 'string' && entry) {
    const found =
      fileInfos.find((file) => file.id === entry) ?? fileInfos.find((file) => file.path === entry);
    if (found) return found.id;
  }
  return fileInfos[0]?.id ?? 'main.py';
}

function syntheticStep(entryId: string, line: number, kind: Step['kind'], out?: string): Step {
  const safeLine = Math.max(1, Math.trunc(Number.isFinite(line) ? line : 1));
  const step: Step = {
    i: 0,
    file: entryId,
    line: safeLine,
    kind,
    frames: [{ depth: 0, fn: '<module>', line: safeLine, file: entryId, vars: [] }],
    dirty: [],
    removed: [],
  };
  if (out) step.out = out;
  return step;
}

function toFileInfos(files: PyFileInput[]): TraceFileInfo[] {
  return files.map((file, index) => {
    const id = typeof file?.id === 'string' && file.id ? file.id : `file_${index}.py`;
    const pathText =
      typeof file?.path === 'string' && file.path ? file.path : id || `file_${index}.py`;
    return { id, path: pathText };
  });
}

interface DirectiveEntry {
  note?: string;
  focus?: string[];
  kind?: ExplainKind;
}

/** 独占一行注释里的指令会挂到「下一条代码行」（与 content/AUTHORING.md 的约定一致） */
function isStandaloneComment(text: string): boolean {
  return text.trimStart().startsWith('#');
}

function resolveDirectiveLine(lines: string[], lineNo: number): number {
  const index = lineNo - 1;
  if (index < 0 || index >= lines.length) return 0;
  if (!isStandaloneComment(lines[index] ?? '')) return lineNo;
  for (let i = index + 1; i < lines.length; i += 1) {
    const text = (lines[i] ?? '').trim();
    if (!text) continue;
    if (text.startsWith('#')) continue;
    return i + 1;
  }
  return 0;
}

function buildDirectiveMaps(
  files: PyFileInput[],
): Map<string, Map<number, DirectiveEntry>> {
  const maps = new Map<string, Map<number, DirectiveEntry>>();
  for (const file of files) {
    const id = typeof file?.id === 'string' ? file.id : '';
    if (!id) continue;
    const source = typeof file?.source === 'string' ? file.source : '';
    const parsed = parseDirectives(source);
    if (parsed.size === 0) continue;
    const lines = source.split(/\r?\n/);
    const result = new Map<number, DirectiveEntry>();
    for (const [lineNo, directive] of parsed) {
      const target = resolveDirectiveLine(lines, lineNo);
      if (!target) continue;
      const entry = result.get(target) ?? {};
      if (directive.kind) entry.kind = directive.kind;
      if (directive.note) entry.note = directive.note;
      if (directive.focus && directive.focus.length > 0) entry.focus = [...directive.focus];
      result.set(target, entry);
    }
    if (result.size > 0) maps.set(id, result);
  }
  return maps;
}

function attachDirectives(steps: Step[], sourceFiles: PyFileInput[]): void {
  if (steps.length === 0) return;
  const maps = buildDirectiveMaps(sourceFiles);
  if (maps.size === 0) return;
  for (const step of steps) {
    const directive = maps.get(step.file)?.get(step.line);
    if (!directive) continue;
    const explain: Explain = { ...(step.explain ?? {}) };
    if (directive.kind) explain.kind = directive.kind;
    if (directive.note) explain.note = directive.note;
    if (directive.focus && directive.focus.length > 0) explain.focus = [...directive.focus];
    step.explain = explain;
  }
}

function clampKnownFile(
  fileId: string | undefined,
  known: Set<string>,
  fallback: string,
): string {
  if (typeof fileId === 'string' && known.has(fileId)) return fileId;
  return fallback;
}

function outputByteLength(steps: Step[]): number {
  let total = 0;
  for (const step of steps) {
    if (step.out) total += Buffer.byteLength(step.out, 'utf8');
  }
  return total;
}

/** 把 runner 的原始轨迹补成严格符合 shared/trace.ts 的 Trace */
function finalizeTrace(
  fileInfos: TraceFileInfo[],
  entryId: string,
  steps: Step[],
  error: TraceError | undefined,
  truncated: boolean,
  limitsHit: string | undefined,
): Trace {
  const known = new Set(fileInfos.map((file) => file.id));
  const fallbackFile = known.has(entryId) ? entryId : fileInfos[0]?.id ?? entryId;
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    step.i = index;
    if (!known.has(step.file)) step.file = fallbackFile;
    for (const frame of step.frames) {
      if (!known.has(frame.file)) frame.file = step.file;
    }
    if (!Number.isFinite(step.line) || step.line < 1) step.line = 1;
    step.dirty = step.dirty.filter((obj: Obj) => Number.isFinite(obj.id));
    step.removed = step.removed.filter((id) => Number.isFinite(id));
  }
  if (steps.length === 0) steps.push(syntheticStep(fallbackFile, 1, 'end'));

  const meta: Trace['meta'] = { language: 'python', files: fileInfos, completed: !error && !truncated && !limitsHit };
  if (truncated) meta.truncated = true;
  if (limitsHit) meta.limitsHit = limitsHit;

  const trace: Trace = {
    meta,
    steps,
    stats: computeStats(steps, outputByteLength(steps)),
  };
  if (error) {
    const line = Math.max(1, Math.trunc(Number.isFinite(error.line) ? error.line : 1));
    trace.error = {
      file: clampKnownFile(error.file, known, fallbackFile),
      line,
      message: error.message || 'Python 执行失败',
      ...(error.hint ? { hint: error.hint } : {}),
    };
  }
  return trace;
}

function runtimeNotReadyTrace(
  fileInfos: TraceFileInfo[],
  entryId: string,
  message: string,
  hint: string,
): Trace {
  const steps = [syntheticStep(entryId, 1, 'error')];
  return finalizeTrace(fileInfos, entryId, steps, { file: entryId, line: 1, message, hint }, false, undefined);
}

/**
 * 执行 Python 程序并录制轨迹。永不抛异常，失败信息写入 trace.error。
 */
export async function runPython(options: RunPythonOptions): Promise<Trace> {
  const input: RunPythonOptions = (options ?? {}) as RunPythonOptions;
  const sourceFiles = Array.isArray(input.files) ? input.files : [];
  const fileInfos = toFileInfos(sourceFiles);
  const entryId = pickEntryId(fileInfos, input.entry);

  if (fileInfos.length === 0) {
    return runtimeNotReadyTrace(
      fileInfos,
      entryId,
      '没有可执行的 Python 文件',
      '请至少提供一个 .py 源文件（files 不能为空）。',
    );
  }

  try {
    const defaultRuntime = resolvePythonRuntime();
    let python = defaultRuntime.python;
    let available = defaultRuntime.available;
    let tracer = defaultRuntime.tracer;
    const customPython =
      typeof input.pythonPath === 'string' && input.pythonPath.trim() ? input.pythonPath.trim() : '';
    if (customPython) {
      python = customPython;
      // 绝对路径要求文件存在；命令名（如 "python"）交给 PATH 解析，启动失败会由 runner 兜底
      available = path.isAbsolute(customPython) ? fs.existsSync(customPython) : true;
      if (path.isAbsolute(customPython)) {
        // 打包后 tracer.py 与 python.exe 一起放在 extraResources 目录里
        const customRuntime = resolvePythonRuntime(path.dirname(customPython));
        if (fs.existsSync(customRuntime.tracer)) tracer = customRuntime.tracer;
      }
    }
    if (!available) {
      return runtimeNotReadyTrace(
        fileInfos,
        entryId,
        `找不到 Python 运行时：${python}`,
        '请先运行 node scripts/fetch-python.mjs 下载 CPython 3.12.10（约 11 MB），或通过 pythonPath 指定 python.exe。',
      );
    }
    if (!fs.existsSync(tracer)) {
      return runtimeNotReadyTrace(
        fileInfos,
        entryId,
        `找不到追踪脚本：${tracer}`,
        '请确认 engine/pytracer/tracer.py 存在，且随应用一起打包到 Python 运行时目录。',
      );
    }

    const outcome = await executePython(input, {
      python,
      tracer,
    });
    attachDirectives(outcome.steps, sourceFiles);
    return finalizeTrace(
      fileInfos,
      outcome.entryId || entryId,
      outcome.steps,
      outcome.error,
      outcome.truncated,
      outcome.limitsHit,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return runtimeNotReadyTrace(
      fileInfos,
      entryId,
      `Python 引擎内部错误：${message}`,
      '请重试；若持续失败请反馈该问题。',
    );
  }
}
