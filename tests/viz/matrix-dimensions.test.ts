import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { buildStepChanges, EMPTY_CHANGES } from '@/viz/changes';
import { collectPanels, parseDirectives } from '@shared/directives';
import { createTraceView } from '@shared/trace';

function run(id: string, stdin: string) {
  const meta = getAlgorithm(id)!;
  const trace = runC({
    files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
    entry: meta.entry,
    stdin,
    language: 'cpp',
  });
  const panels = collectPanels(parseDirectives(meta.files[meta.entry] ?? ''));
  const view = createTraceView(trace);
  return { trace, panels, view };
}

describe('矩阵逻辑尺寸', () => {
  it('LCS ABC/DEF 保留 4×4（含第 0 行列）', () => {
    const { trace, panels, view } = run('dp/lcs', 'ABC DEF');
    const index = trace.steps.reduce((last, current, i) => (current.frames.length > 0 ? i : last), 0);
    const step = trace.steps[index];
    const objects = view.objectAt(index);
    const spec = panels.find((panel) => panel.id === 'dp')!;
    const scene = buildPanel({ step, index, objects, spec, focus: buildFocus(step), changes: EMPTY_CHANGES });
    expect(scene.nodes.filter((node) => node.shape === 'cell')).toHaveLength(16);
  });

  it('0/1 背包 3 件/容量 9 保留 4×10', () => {
    const { trace, panels, view } = run('dp/knapsack-01', '3 9\n10 10\n11 12\n12 13');
    const index = trace.steps.reduce((last, current, i) => (current.frames.length > 0 ? i : last), 0);
    const step = trace.steps[index];
    const objects = view.objectAt(index);
    const spec = panels.find((panel) => panel.id === 'dp')!;
    const scene = buildPanel({ step, index, objects, spec, focus: buildFocus(step), changes: EMPTY_CHANGES });
    expect(scene.nodes.filter((node) => node.shape === 'cell')).toHaveLength(40);
  });

  it('编辑距离 50 字符先检查长度，不先越界写 char 缓冲', () => {
    const meta = getAlgorithm('dp/edit-distance')!;
    const trace = runC({
      files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
      entry: meta.entry,
      stdin: `${'A'.repeat(60)} ${'A'.repeat(60)}`,
      language: 'cpp',
    });
    expect(trace.output).toMatch(/(?:string|char\*) length must be <= 50/);
    expect(trace.error?.message ?? '').not.toContain('越界');
  });
});
