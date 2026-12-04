import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';

function run(id: string, stdin: string, maxTraceSteps: number) {
  const meta = getAlgorithm(id)!;
  return runC({
    files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
    entry: meta.entry,
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps, maxExecSteps: 200000, timeMs: 30000 },
  });
}

describe('轨迹截断不丢最终输出', () => {
  const lcsInput = `${'A'.repeat(50)} ${'A'.repeat(50)}`;

  it('LCS 50×50 在 6000 步截断时仍保留最终 50', () => {
    const trace = run('dp/lcs', lcsInput, 6000);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.completed).toBe(true);
    expect(trace.output?.trim()).toBe('50');
  });

  it('编辑器 5000 步预算下仍保留最终输出', () => {
    const trace = run('dp/lcs', lcsInput, 5000);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.completed).toBe(true);
    expect(trace.steps).toHaveLength(5000);
    expect(trace.output?.trim()).toBe('50');
  });

  it('0/1 与完全背包 10×200 截断时仍保留答案', () => {
    const input = `10 200\n${Array.from({ length: 10 }, () => '1 1').join('\n')}`;
    const zeroOne = run('dp/knapsack-01', input, 6000);
    const full = run('dp/knapsack-full', input, 6000);
    expect(zeroOne.meta.truncated).toBe(true);
    expect(zeroOne.output?.trim()).toBe('10');
    expect(full.meta.truncated).toBe(true);
    expect(full.output?.trim()).toBe('200');
  });
});
