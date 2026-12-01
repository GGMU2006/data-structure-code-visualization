import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';
import type { AlgorithmMeta } from '@content/catalog/types';

function runWithInput(meta: AlgorithmMeta, stdin: string) {
  const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
  const trace = runC({ files, entry: meta.entry, stdin });
  let output = '';
  for (const step of trace.steps) if (step.out) output += step.out;
  return { trace, output };
}

describe.each(ALGORITHMS.map((meta) => [meta.title, meta] as const))('预设输入 · %s', (_title, meta) => {
  const presets = meta.input?.presets ?? [];

  it('每组预设都能产生非空输出', () => {
    for (const preset of presets) {
      const { trace, output } = runWithInput(meta, preset.text);
      expect(trace.error, `预设「${preset.name}」运行出错：${trace.error?.message}`).toBeUndefined();
      expect(output.trim().length, `预设「${preset.name}」输出为空（可能被轨迹预算截断）`).toBeGreaterThan(0);
    }
  });
});
