import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { ALGORITHM_MAP } from '@content/catalog/registry';

function runAlgorithm(id: string, stdin: string) {
  const meta = ALGORITHM_MAP.get(id);
  if (!meta) throw new Error(`missing ${id}`);
  return runC({
    files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
    entry: meta.entry,
    language: 'cpp',
    stdin,
    limits: { maxTraceSteps: 12000, maxExecSteps: 300000, timeMs: 10000 },
  });
}

describe('F04 教学样例规模边界', () => {
  it('计数排序在索引前拒绝非法 n、负数和越界值', () => {
    for (const [input, message] of [
      ['65\n', 'n 必须在 0..64'],
      ['-1\n', 'n 必须在 0..64'],
      ['1\n64\n', 'A[i] 必须在 0..63'],
      ['1\n-1\n', 'A[i] 必须在 0..63'],
    ] as const) {
      const trace = runAlgorithm('sort/count', input);
      expect(trace.error, input).toBeUndefined();
      expect(trace.output, input).toContain(message);
    }
    const full = runAlgorithm('sort/count', `64\n${Array.from({ length: 64 }, (_, i) => i % 64).join(' ')}\n`);
    expect(full.error, full.error?.message).toBeUndefined();
    expect(full.meta.completed).toBe(true);
    expect(full.output?.trim().split(/\s+/)).toHaveLength(64);
  });

  it('逆序对明确 n 上限并保持 64 项合法', () => {
    const tooMany = runAlgorithm('sort/inversion', `65\n${Array.from({ length: 65 }, () => '1').join(' ')}\n`);
    expect(tooMany.error, tooMany.error?.message).toBeUndefined();
    expect(tooMany.output).toContain('n 必须在 0..64');
    const full = runAlgorithm('sort/inversion', `64\n${Array.from({ length: 64 }, (_, i) => 64 - i).join(' ')}\n`);
    expect(full.error, full.error?.message).toBeUndefined();
    expect(full.output).toBe('2016');
  });

  it('转置明确 1..8 规模并拒绝 9×8', () => {
    for (const input of ['9 8\n', '0 3\n', '3 9\n']) {
      const trace = runAlgorithm('array-string/matrix-transpose', input);
      expect(trace.error, input).toBeUndefined();
      expect(trace.output).toContain('n 和 m 必须在 1..8');
    }
    const rows = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => i * 8 + j).join(' ')).join('\n');
    const full = runAlgorithm('array-string/matrix-transpose', `8 8\n${rows}\n`);
    expect(full.error, full.error?.message).toBeUndefined();
    expect(full.meta.completed).toBe(true);
  });

  it('LCS 超长串和背包负重量也在写入/索引前诊断', () => {
    const lcs = runAlgorithm('dp/lcs', `${'A'.repeat(600)} B\n`);
    expect(lcs.error, lcs.error?.message).toBeUndefined();
    expect(lcs.output).toContain('string length must be <= 50');
    const knapsack = runAlgorithm('dp/knapsack-01', '1 5\n-1 3\n');
    expect(knapsack.error, knapsack.error?.message).toBeUndefined();
    expect(knapsack.output).toContain('w[i] must be >= 0');
  });
});
