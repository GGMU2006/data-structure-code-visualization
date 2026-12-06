import { describe, expect, it } from 'vitest';
import { runC } from '../../engine/cinterp';

/**
 * S2-04 预算与完成状态：
 * 同一个有限程序做“完整录制 / 小步数预算 / 小字节预算”三轮，
 * stdout 与“执行是否完成”必须一致，只有录制被截断；
 * 截断原因、最后录制步（steps.length）和完整输出（trace.output）要对得上。
 */
const SOURCE = `#include <stdio.h>
int main() {
  int sum = 0;
  for (int i = 1; i <= 120; i++) {
    sum += i;
    printf("%d\\n", sum);
  }
  return 0;
}`;

const base = {
  files: [{ id: 'main.c', path: 'main.c', source: SOURCE }],
  entry: 'main.c',
  language: 'c' as const,
};

const full = runC({ ...base, limits: { maxTraceSteps: 100_000, maxExecSteps: 200_000, maxTraceBytes: 32 * 1024 * 1024 } });

describe('S2-04 三轮预算对照（同一程序）', () => {
  it('完整录制：未截断、执行完成、输出完整', () => {
    expect(full.error).toBeUndefined();
    expect(full.meta.truncated).toBeUndefined();
    expect(full.meta.completed).toBe(true);
    expect(full.output?.split('\n').filter(Boolean)).toHaveLength(120);
    expect(full.stats?.outputBytes).toBe(full.output?.length);
  });

  it('小步数预算：只截记录制，stdout 与完成状态不变', () => {
    const limited = runC({ ...base, limits: { maxTraceSteps: 25, maxExecSteps: 200_000, maxTraceBytes: 32 * 1024 * 1024 } });
    expect(limited.error).toBeUndefined();
    expect(limited.meta.truncated).toBe(true);
    expect(limited.meta.limitsHit).toBe('traceSteps');
    expect(limited.meta.completed).toBe(true);
    expect(limited.steps).toHaveLength(25);
    // 最后录制步就是第 24 步（0 基），且执行仍在继续
    expect(limited.steps[limited.steps.length - 1].i).toBe(24);
    // 截断不影响 stdout：与完整录制完全相同
    expect(limited.output).toBe(full.output);
    expect(limited.stats?.outputBytes).toBe(full.stats?.outputBytes);
  });

  it('小字节预算：同样只截记录制，stdout 与完成状态不变', () => {
    const limited = runC({ ...base, limits: { maxTraceSteps: 100_000, maxExecSteps: 200_000, maxTraceBytes: 9_000 } });
    expect(limited.error).toBeUndefined();
    expect(limited.meta.truncated).toBe(true);
    expect(limited.meta.limitsHit).toBe('traceBytes');
    expect(limited.meta.completed).toBe(true);
    expect(limited.steps.length).toBeGreaterThan(0);
    expect(limited.steps.length).toBeLessThan(full.steps.length);
    expect(limited.output).toBe(full.output);
    expect(limited.stats?.outputBytes).toBe(full.stats?.outputBytes);
  });

  it('截断轨迹仍通过完整性校验，且最后一步是合法索引', () => {
    const limited = runC({ ...base, limits: { maxTraceSteps: 30, maxExecSteps: 200_000, maxTraceBytes: 32 * 1024 * 1024 } });
    expect(limited.steps.every((step, index) => step.i === index)).toBe(true);
    expect(limited.steps[limited.steps.length - 1].line).toBeGreaterThan(0);
  });

  it('输出量较大：stdout 被 maxOutputBytes 截断，仍标记执行完成', () => {
    const noisy = runC({
      files: [{ id: 'main.c', path: 'main.c', source: 'int main() { for (int i = 0; i < 500; i++) printf("abcdefghij"); return 0; }' }],
      entry: 'main.c',
      language: 'c' as const,
      limits: { maxTraceSteps: 10_000, maxExecSteps: 200_000, maxOutputBytes: 1000 },
    });
    expect(noisy.meta.outputTruncated).toBe(true);
    expect((noisy.output ?? '').length).toBeLessThanOrEqual(1000);
    expect(noisy.meta.completed).toBe(true);
  });

  it('超时：标记 time 预算，不标完整执行', () => {
    const slow = runC({
      files: [{ id: 'main.c', path: 'main.c', source: 'int main() { int i = 0; while (1) { i = i + 1; } return 0; }' }],
      entry: 'main.c',
      language: 'c' as const,
      limits: { maxTraceSteps: 100_000, maxExecSteps: 50_000_000, timeMs: 1 },
    });
    expect(slow.meta.truncated).toBe(true);
    expect(slow.meta.limitsHit).toBe('time');
    expect(slow.meta.completed).not.toBe(true);
  });

  it('运行错误：带 error，不冒充完整执行', () => {
    const broken = runC({
      files: [{ id: 'main.c', path: 'main.c', source: 'int main() { int a = 1 / 0; return a; }' }],
      entry: 'main.c',
      language: 'c' as const,
      limits: { maxTraceSteps: 5000, maxExecSteps: 200_000, timeMs: 5000 },
    });
    expect(broken.error).toBeDefined();
    expect(broken.meta.completed).not.toBe(true);
  });
});
