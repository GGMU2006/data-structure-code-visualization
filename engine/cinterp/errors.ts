/**
 * 解释器错误模型。
 *
 * 所有面向用户的错误都带 (file, line) 与中文 hint；执行器只会把错误写进
 * Trace.error，绝不把异常抛给调用方（runC 的最外层还会兜底捕获）。
 */

export interface CErrorInfo {
  file: string;
  line: number;
  message: string;
  hint?: string;
}

export class CError extends Error {
  readonly info: CErrorInfo;

  /** 若错误由预算限制触发，记录限制名（steps/time/depth/objects/output/traceSteps） */
  readonly limit?: string;

  constructor(info: CErrorInfo, limit?: string) {
    super(info.message);
    this.name = 'CError';
    this.info = info;
    this.limit = limit;
  }
}

/** 抛出结构化解释器错误（总是 never） */
export function fail(file: string, line: number, message: string, hint?: string): never {
  throw new CError({ file, line: Math.max(1, Math.trunc(line) || 1), message, hint });
}

export function toErrorInfo(err: unknown, fallback: { file: string; line: number }): CErrorInfo {
  if (err instanceof CError) return err.info;
  if (err instanceof Error) {
    return {
      file: fallback.file,
      line: Math.max(1, Math.trunc(fallback.line) || 1),
      message: `解释器内部错误：${err.message}`,
      hint: '请把这段源码与操作步骤反馈给开发者；可尝试简化代码后重试。',
    };
  }
  return {
    file: fallback.file,
    line: Math.max(1, Math.trunc(fallback.line) || 1),
    message: '解释器遇到未知错误',
    hint: '请检查源码是否属于受支持的 C/C++ 子集。',
  };
}
