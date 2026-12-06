import { describe, expect, it } from 'vitest';
import { DEFAULT_EDITOR_LIMITS, resolveEditorLimits } from '@/editor/limits';

describe('编辑器运行预算覆盖', () => {
  it('无覆盖时返回默认值副本', () => {
    const limits = resolveEditorLimits(null);
    expect(limits).toEqual(DEFAULT_EDITOR_LIMITS);
    expect(limits).not.toBe(DEFAULT_EDITOR_LIMITS);
  });

  it('只接受正整数字段，其余沿用默认', () => {
    const limits = resolveEditorLimits({ maxExecSteps: 5_000_000, timeMs: 30_000, maxTraceSteps: -1, maxTraceBytes: 0 });
    expect(limits.maxExecSteps).toBe(5_000_000);
    expect(limits.timeMs).toBe(30_000);
    expect(limits.maxTraceSteps).toBe(DEFAULT_EDITOR_LIMITS.maxTraceSteps);
    expect(limits.maxTraceBytes).toBe(DEFAULT_EDITOR_LIMITS.maxTraceBytes);
  });

  it('小数向下取整，非法类型忽略', () => {
    const limits = resolveEditorLimits({ maxExecSteps: 12_345.9, timeMs: '1000' as unknown as number });
    expect(limits.maxExecSteps).toBe(12_345);
    expect(limits.timeMs).toBe(DEFAULT_EDITOR_LIMITS.timeMs);
  });
});
