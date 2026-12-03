import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { ALGORITHM_MAP } from '@content/catalog/registry';
import { defineAlgorithm } from '@content/catalog/define';
import { parseDirectives } from '@shared/directives';

function runVariant(id: string, stdin?: string) {
  const meta = ALGORITHM_MAP.get(id);
  if (!meta) throw new Error(`missing ${id}`);
  const variant = meta.variants?.find((item) => item.id === 'vector');
  if (!variant) throw new Error(`missing vector variant ${id}`);
  const preset = meta.input?.presets[meta.input.defaultIndex ?? 0];
  return {
    trace: runC({
      files: Object.entries(variant.files).map(([path, source]) => ({ id: path, path, source })),
      entry: variant.entry,
      language: 'cpp',
      stdin: stdin ?? preset?.text ?? '',
      limits: { maxTraceSteps: 12000, maxExecSteps: 300000, timeMs: 10000 },
    }),
    expected: variant.expectedOutput ?? meta.expectedOutput,
    source: variant.files[variant.entry],
  };
}

const EXACT_OUTPUT: Record<string, string> = {
  'sort/count': '1 1 2 3 3 3 4 4 ',
  'sort/inversion': '4',
  'array-string/matrix-transpose': '1 4 \n2 5 \n3 6 \n',
  'dp/lcs': '4\n',
  'dp/knapsack-01': '16\n',
};

describe('F03 vector 教学写法变体', () => {
  it.each([
    ['sort/count', '1 1 2 3 3 3 4 4'],
    ['sort/inversion', '4'],
    ['array-string/matrix-transpose', '1 4 \n2 5 \n3 6 '],
    ['dp/lcs', '4'],
    ['dp/knapsack-01', '16'],
  ])('%s 可运行且输出与数组版一致', (id, expected) => {
    const { trace, expected: variantExpected, source } = runVariant(id);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(trace.output?.trim()).toBe(variantExpected.trim());
    expect(trace.output?.trim()).toBe(expected.trim());
    expect(trace.output).toBe(EXACT_OUTPUT[id]);
    expect(source).toContain('vector<');
    expect(source).not.toContain('int A[64]');
    const directives = parseDirectives(source);
    let notes = 0;
    let focus = 0;
    for (const directive of directives.values()) {
      if (directive.note) notes += 1;
      if (directive.focus?.length) focus += 1;
    }
    expect(notes, `${id} @note`).toBeGreaterThanOrEqual(4);
    expect(focus, `${id} @focus`).toBeGreaterThanOrEqual(3);
  });

  it('五个算法都只挂一个明确标注的 vector 变体', () => {
    for (const id of ['sort/count', 'sort/inversion', 'array-string/matrix-transpose', 'dp/lcs', 'dp/knapsack-01']) {
      const meta = ALGORITHM_MAP.get(id);
      expect(meta?.variants?.map((variant) => variant.id)).toEqual(['vector']);
      expect(meta?.variants?.[0].label).toContain('vector');
    }
  });

  it('vector 变体同样在索引前拒绝超限输入', () => {
    for (const [id, input, message] of [
      ['sort/count', '65\n', 'n 必须在 0..64'],
      ['sort/count', '1\n64\n', 'A[i] 必须在 0..63'],
      ['sort/inversion', '65\n', 'n 必须在 0..64'],
      ['array-string/matrix-transpose', '9 8\n', 'n 和 m 必须在 1..8'],
      ['dp/lcs', `${'A'.repeat(600)} B\n`, 'string length must be <= 50'],
      ['dp/knapsack-01', '1 5\n-1 3\n', 'w[i] must be >= 0'],
    ] as const) {
      const { trace } = runVariant(id, input);
      expect(trace.error, `${id} ${input.slice(0, 20)}`).toBeUndefined();
      expect(trace.output).toContain(message);
    }
  });

  it('defineAlgorithm 拒绝缺入口、重复 id 的变体', () => {
    const meta = ALGORITHM_MAP.get('sort/count');
    if (!meta) throw new Error('missing sort/count');
    expect(() =>
      defineAlgorithm({
        ...meta,
        variants: [{ id: 'bad', label: 'bad', entry: 'missing.cpp', files: {}, expectedOutput: 'x' }],
      }),
    ).toThrow(/缺少入口文件/);
    expect(() =>
      defineAlgorithm({
        ...meta,
        variants: [
          { id: 'dup', label: 'a', entry: 'main.cpp', files: { 'main.cpp': 'int main(){}' }, expectedOutput: 'x' },
          { id: 'dup', label: 'b', entry: 'main.cpp', files: { 'main.cpp': 'int main(){}' }, expectedOutput: 'x' },
        ],
      }),
    ).toThrow(/id 重复/);
  });

  it('记录 vector 变体的引擎内存与轨迹体积', () => {
    const rows: Array<Record<string, number | string>> = [];
    for (const id of ['sort/count', 'sort/inversion', 'array-string/matrix-transpose', 'dp/lcs', 'dp/knapsack-01']) {
      const before = process.memoryUsage().heapUsed;
      const { trace } = runVariant(id);
      const after = process.memoryUsage().heapUsed;
      const traceBytes = Buffer.byteLength(JSON.stringify(trace));
      rows.push({
        id,
        steps: trace.steps.length,
        traceBytes,
        heapDeltaMB: Number(((after - before) / 1024 / 1024).toFixed(1)),
      });
      expect(trace.steps.length).toBeGreaterThan(0);
      expect(traceBytes).toBeLessThan(1_000_000);
    }
    console.log(JSON.stringify(rows));
  });
});
