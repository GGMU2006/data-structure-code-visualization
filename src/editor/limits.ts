/** 编辑器动画运行预算：默认值 + 可被测试/诊断覆盖（window.__CODEVERSE_EDITOR_LIMITS__）。 */

export interface EditorRunLimits {
  maxTraceSteps: number;
  maxTraceBytes: number;
  maxExecSteps: number;
  timeMs: number;
}

export const DEFAULT_EDITOR_LIMITS: EditorRunLimits = {
  maxTraceSteps: 5000,
  maxTraceBytes: 16 * 1024 * 1024,
  maxExecSteps: 200000,
  timeMs: 6000,
};

const POSITIVE_INTS: Array<keyof EditorRunLimits> = ['maxTraceSteps', 'maxTraceBytes', 'maxExecSteps', 'timeMs'];

/** 合并覆盖值：只接受正整数字段，其余字段沿用默认。 */
export function resolveEditorLimits(override?: Partial<EditorRunLimits> | null): EditorRunLimits {
  if (!override || typeof override !== 'object') return { ...DEFAULT_EDITOR_LIMITS };
  const merged: EditorRunLimits = { ...DEFAULT_EDITOR_LIMITS };
  for (const key of POSITIVE_INTS) {
    const value = override[key];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) merged[key] = Math.floor(value);
  }
  return merged;
}

/** 编辑器在点击“运行”时读取一次；只有证据/诊断模式（__CODEVERSE_EVIDENCE__）才允许覆盖预算。 */
export function readEditorLimitsOverride(): Partial<EditorRunLimits> | null {
  const scope = globalThis as { __CODEVERSE_EVIDENCE__?: unknown; __CODEVERSE_EDITOR_LIMITS__?: unknown };
  if (scope.__CODEVERSE_EVIDENCE__ !== true) return null;
  const source = scope.__CODEVERSE_EDITOR_LIMITS__;
  return source && typeof source === 'object' ? (source as Partial<EditorRunLimits>) : null;
}
