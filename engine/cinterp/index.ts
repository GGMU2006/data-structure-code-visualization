/**
 * C/C++ 子集解释器 + 执行轨迹录制的公开接口。
 *
 * 渲染层只需要：
 *   const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source }] });
 * 即可获得严格符合 shared/trace.ts 的 Trace；runC 同步执行、绝不抛出异常。
 */

import type { Step, Trace, TraceError, TraceFileInfo, TraceMeta } from '../../shared/trace';
import { computeStats, validateTrace } from '../../shared/trace';
import type { PpSourceFile } from './preprocess';
import { parseFiles, parseSingleSource } from './parser';
import type { CErrorInfo } from './errors';
import { checkCppUnsupported } from './cppcheck';
import { transformCppStreams } from './cppstream';
import { transformCppStl } from './cppstl';
import { executeProgram, type EngineLimits } from './exec';
import type { LintDiagnostic } from '../../shared/lint';

export interface CFileInput {
  id: string;
  path: string;
  source: string;
}

export interface CinterpLimits {
  /** 执行步预算，默认 200_000 */
  maxExecSteps?: number;
  /** 录制步数上限，默认 6_000；超出后继续执行但不再录制 */
  maxTraceSteps?: number;
  /** 录制轨迹字节上限（按 JSON 字符数近似）；默认不限制，编辑器会显式传入 */
  maxTraceBytes?: number;
  /** 调用深度上限，默认 500 */
  maxDepth?: number;
  /** 对象数量上限，默认 10_000 */
  maxObjects?: number;
  /** 输出字节上限，默认 1_000_000 */
  maxOutputBytes?: number;
  /** 墙钟时间预算（毫秒），默认 5000 */
  timeMs?: number;
}

export interface RunCOptions {
  files: CFileInput[];
  /** 入口文件 id，默认第一个 */
  entry?: string;
  /** 显式语言；不传时按源码特征自动判断 */
  language?: 'c' | 'cpp';
  stdin?: string;
  limits?: CinterpLimits;
}

export type ParseCResult = { program: unknown } | { error: CErrorInfo };

const DEFAULT_LIMITS: Required<CinterpLimits> = {
  maxExecSteps: 200_000,
  maxTraceSteps: 6_000,
  maxTraceBytes: Number.MAX_SAFE_INTEGER,
  maxDepth: 500,
  maxObjects: 10_000,
  maxOutputBytes: 1_000_000,
  timeMs: 5_000,
};

function positive(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  const n = Math.floor(value);
  return n > 0 ? n : 1;
}

function resolveLimits(limits: CinterpLimits | undefined): EngineLimits {
  return {
    maxExecSteps: positive(limits?.maxExecSteps, DEFAULT_LIMITS.maxExecSteps),
    maxTraceSteps: positive(limits?.maxTraceSteps, DEFAULT_LIMITS.maxTraceSteps),
    maxTraceBytes: positive(limits?.maxTraceBytes, DEFAULT_LIMITS.maxTraceBytes),
    maxDepth: positive(limits?.maxDepth, DEFAULT_LIMITS.maxDepth),
    maxObjects: positive(limits?.maxObjects, DEFAULT_LIMITS.maxObjects),
    maxOutputBytes: positive(limits?.maxOutputBytes, DEFAULT_LIMITS.maxOutputBytes),
    timeMs: positive(limits?.timeMs, DEFAULT_LIMITS.timeMs),
  };
}

function detectLanguage(files: CFileInput[]): 'c' | 'cpp' {
  const patterns: RegExp[] = [
    /\bnew\s+[A-Za-z_(]/,
    /\bdelete\b/,
    /\bnullptr\b/,
    /\bbool\b/,
    /\bclass\b/,
    /\btemplate\s*</,
    /\bnamespace\b/,
    /\bstd::/,
    /\b(?:int|char|short|long|float|double|bool|void|auto|struct\s+[A-Za-z_]\w*)\s*&\s*[A-Za-z_]\w*\s*(?:=|,|\)|;)/,
  ];
  for (const file of files) {
    for (const pattern of patterns) {
      if (pattern.test(file.source)) return 'cpp';
    }
  }
  return 'c';
}

function toTraceFiles(files: CFileInput[]): TraceFileInfo[] {
  return files.map((file) => ({ id: file.id, path: file.path }));
}

function errorTrace(
  files: CFileInput[],
  error: CErrorInfo,
  language: 'c' | 'cpp',
  limits: EngineLimits,
): Trace {
  const known = new Set(files.map((file) => file.id));
  const file = known.has(error.file) ? error.file : (files[0]?.id ?? error.file);
  const line = Number.isFinite(error.line) && error.line >= 1 ? Math.trunc(error.line) : 1;
  const step: Step = {
    i: 0,
    file,
    line,
    kind: 'error',
    frames: [],
    dirty: [],
    removed: [],
    explain: { note: error.message },
  };
  const meta: TraceMeta = { language, files: toTraceFiles(files) };
  // 解析失败时没有执行，truncated 不设置；limits 参数仅用于签名一致性
  void limits;
  const trace: Trace = {
    meta,
    steps: [step],
    error: {
      file: error.file,
      line,
      message: error.message,
      hint: error.hint,
    },
    stats: computeStats([step], 0),
  };
  return trace;
}

function ensureKnownFileId(files: CFileInput[], id: string): string {
  return files.some((file) => file.id === id) ? id : (files[0]?.id ?? id);
}

/**
 * 只在错误明确属于旧 string/class 或非 int vector 元素类型时回退。
 * 带 vector 语义的新错误保持新路径诊断，不静默改成旧正则动画。
 */
function isLegacyVectorFallback(error: CErrorInfo): boolean {
  if (error.message.includes('只支持 vector<int>')) return true;
  if (error.message.includes('暂不支持 C++ STL')) return true;
  if (!error.message.includes('vector')) return true;
  return false;
}

/**
 * 同步执行 C/C++ 子集程序并返回轨迹。
 * 任何错误（预处理/解析/运行时/预算）都写入 Trace.error，不向调用方抛异常。
 */
export function runC(options: RunCOptions): Trace {
  const files = Array.isArray(options?.files) ? options.files.filter((file) => file && typeof file.source === 'string') : [];
  const language = options?.language ?? detectLanguage(files);
  const limits = resolveLimits(options?.limits);
  const fallbackFile = files[0]?.id ?? 'main.c';
  if (files.length === 0) {
    return errorTrace(
      files,
      {
        file: fallbackFile,
        line: 1,
        message: '没有传入任何源文件',
        hint: '请在 RunCOptions.files 中至少提供一个 C 文件。',
      },
      language,
      limits,
    );
  }
  const entryId = options?.entry ?? files[0].id;
  if (!files.some((file) => file.id === entryId)) {
    return errorTrace(
      files,
      {
        file: fallbackFile,
        line: 1,
        message: `找不到入口文件 ${entryId}`,
        hint: '请检查 RunCOptions.entry 是否是 files 中的 id。',
      },
      language,
      limits,
    );
  }
  try {
    // 先尝试原生 vector/typed AST；只做流转换，不进入 cppstl 正则降级。
    if (language === 'cpp') {
      const directFiles = files.map((file) => ({ ...file, source: transformCppStreams(file.source) }));
      // 旧流方向错误保留原有诊断，不进入新执行路径。
      if (files.some((file) => /\b(?:cout\s*>>|cin\s*<<)/.test(file.source))) {
        // fall through to legacy
      } else {
        const directPp: PpSourceFile[] = directFiles.map((file) => ({ id: file.id, path: file.path, source: file.source }));
        const direct = parseFiles(directPp, entryId, true);
        if (direct.program) {
          return executeProgram({
            program: direct.program,
            files: directFiles,
            limits,
            stdin: options?.stdin ?? '',
            entryFile: entryId,
            language,
          });
        }
        if (direct.error && !isLegacyVectorFallback(direct.error)) {
          return errorTrace(files, direct.error, language, limits);
        }
      }
    }
    const workingFiles =
      language === 'cpp'
        ? files.map((file) => ({ ...file, source: transformCppStreams(transformCppStl(file.source)) }))
        : files;
    const ppFiles: PpSourceFile[] = workingFiles.map((file) => ({ id: file.id, path: file.path, source: file.source }));
    if (language === 'cpp') {
      const issue = checkCppUnsupported(workingFiles);
      if (issue) return errorTrace(files, issue, language, limits);
    }
    const parsed = parseFiles(ppFiles, entryId, language === 'cpp');
    if (parsed.error) {
      return errorTrace(files, parsed.error, language, limits);
    }
    if (!parsed.program) {
      return errorTrace(
        files,
        { file: entryId, line: 1, message: '解析器没有返回程序', hint: '这通常是解释器内部错误。' },
        language,
        limits,
      );
    }
    return executeProgram({
      program: parsed.program,
      files: workingFiles,
      limits,
      stdin: options?.stdin ?? '',
      entryFile: entryId,
      language,
    });
  } catch (err) {
    const info: CErrorInfo =
      err instanceof Error && 'info' in err
        ? (err as { info: CErrorInfo }).info
        : {
            file: entryId,
            line: 1,
            message: err instanceof Error ? `解释器内部错误：${err.message}` : '解释器遇到未知错误',
            hint: '请检查源码是否属于受支持的 C/C++ 子集。',
          };
    return errorTrace(files, { ...info, file: ensureKnownFileId(files, info.file) }, language, limits);
  }
}

/**
 * 只解析，不执行。便于测试解析器与语法覆盖。
 * 成功返回 { program }，失败返回 { error }。
 */
export function parseC(source: string, fileId: string): ParseCResult {
  try {
    const result = parseSingleSource(source, fileId);
    if (result.error) return { error: result.error };
    if (!result.program) {
      return { error: { file: fileId, line: 1, message: '解析器没有返回程序', hint: '这通常是解释器内部错误。' } };
    }
    return { program: result.program };
  } catch (err) {
    if (err instanceof Error && 'info' in err) {
      return { error: (err as { info: CErrorInfo }).info };
    }
    return {
      error: {
        file: fileId,
        line: 1,
        message: err instanceof Error ? `解析器内部错误：${err.message}` : '解析器遇到未知错误',
        hint: '请检查源码是否属于受支持的 C/C++ 子集。',
      },
    };
  }
}

/** 便捷校验：返回轨迹问题列表（空数组表示合法） */
export function checkTrace(trace: Trace): string[] {
  return validateTrace(trace);
}

/**
 * 只做语法检查，不执行程序。供编辑器红波浪线使用。
 * C/C++ 会先走预处理（处理 #include/#define），再解析全部文件。
 */
export function lintC(options: { files: CFileInput[]; entry?: string; language?: 'c' | 'cpp' }): LintDiagnostic[] {
  const files = Array.isArray(options?.files)
    ? options.files.filter((file) => file && typeof file.source === 'string')
    : [];
  if (files.length === 0) return [];
  const language = options?.language ?? detectLanguage(files);
  if (language === 'cpp') {
    const directFiles = files.map((file) => ({ ...file, source: transformCppStreams(file.source) }));
    const directPp: PpSourceFile[] = directFiles.map((file) => ({ id: file.id, path: file.path, source: file.source }));
    const direct = parseFiles(directPp, files.some((file) => file.id === options.entry) ? options.entry! : files[0].id, true);
    if (direct.program) return [];
    if (direct.error && !isLegacyVectorFallback(direct.error)) {
      return [
        {
          file: files.some((file) => file.id === direct.error?.file) ? (direct.error.file as string) : files[0].id,
          line: Math.max(1, direct.error.line),
          message: direct.error.message,
          hint: direct.error.hint,
          severity: 'error',
        },
      ];
    }
  }
  const transformedFiles =
    language === 'cpp' ? files.map((file) => ({ ...file, source: transformCppStl(file.source) })) : files;
  if (language === 'cpp') {
    const issue = checkCppUnsupported(transformedFiles);
    if (issue) {
      const known = files.some((file) => file.id === issue.file) ? issue.file : files[0].id;
      return [
        {
          file: known,
          line: Math.max(1, issue.line),
          message: issue.message,
          hint: issue.hint,
          severity: 'error',
        },
      ];
    }
  }
  const entryId = options?.entry && files.some((file) => file.id === options.entry) ? options.entry : files[0].id;
  try {
    const workingFiles =
      language === 'cpp'
        ? transformedFiles.map((file) => ({ ...file, source: transformCppStreams(file.source) }))
        : files;
    const ppFiles: PpSourceFile[] = workingFiles.map((file) => ({ id: file.id, path: file.path, source: file.source }));
    const parsed = parseFiles(ppFiles, entryId, language === 'cpp');
    if (parsed.error) {
      return [
        {
          file: files.some((file) => file.id === parsed.error?.file) ? (parsed.error.file as string) : entryId,
          line: Math.max(1, parsed.error.line),
          message: parsed.error.message,
          hint: parsed.error.hint,
          severity: 'error',
        },
      ];
    }
  } catch (err) {
    const info =
      err instanceof Error && 'info' in err
        ? (err as { info: CErrorInfo }).info
        : { file: entryId, line: 1, message: err instanceof Error ? err.message : '语法检查失败' };
    return [{ file: info.file, line: Math.max(1, info.line), message: info.message, hint: info.hint, severity: 'error' }];
  }
  return [];
}

export type { Trace, TraceError };
