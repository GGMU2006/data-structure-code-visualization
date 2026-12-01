import { describe, expect, it } from 'vitest';
import type { Scene } from '@shared/scene';
import { createTraceView, validateTrace } from '@shared/trace';
import { collectPanels, parseDirectives } from '@shared/directives';
import { ALGORITHMS, algorithmsOf } from '@content/catalog/registry';
import { CATEGORIES } from '@content/catalog/categories';
import { buildFocus } from '@/viz/focus';
import { buildPanel } from '@/viz/buildPanel';
import { EMPTY_CHANGES } from '@/viz/changes';
import { normalizeOutput, runAlgorithm } from './support';

const STEP_SAMPLE = [0, 0.5, 0.9];

function checkScene(scene: Scene): void {
  expect(scene.nodes.length, '场景为空').toBeGreaterThan(0);
  expect(Number.isFinite(scene.width) && Number.isFinite(scene.height)).toBe(true);
  const ids = new Set(scene.nodes.map((node) => node.id));
  for (const node of scene.nodes) {
    expect(Number.isFinite(node.x) && Number.isFinite(node.y)).toBe(true);
  }
  for (const edge of scene.edges) {
    expect(ids.has(edge.from), `边 ${edge.id} 起点不存在`).toBe(true);
    expect(ids.has(edge.to), `边 ${edge.id} 终点不存在`).toBe(true);
  }
}

describe.each(CATEGORIES.map((category) => [category.name, category.id] as const))(
  '内容一致性 · %s',
  (_name, category) => {
    const entries = algorithmsOf(category);

    if (entries.length === 0) {
      it('该分类尚未注入内容（占位）', () => {
        expect(true).toBe(true);
      });
      return;
    }

    for (const meta of entries) {
      it(meta.title, () => {
        const { trace, output } = runAlgorithm(meta);
        expect(trace.error, `运行出错：${trace.error?.file}:${trace.error?.line} ${trace.error?.message}`).toBeUndefined();
        expect(normalizeOutput(output)).toBe(normalizeOutput(meta.expectedOutput));
        expect(trace.steps.length).toBeGreaterThanOrEqual(5);
        expect(trace.steps.length).toBeLessThanOrEqual(6000);
        expect(validateTrace(trace)).toEqual([]);

        const directives = parseDirectives(meta.files[meta.entry]);
        const panels = collectPanels(directives);
        expect(panels.length, '至少声明一个 @panel').toBeGreaterThan(0);

        const view = createTraceView(trace);
        const sampleIndices = [
          ...new Set(STEP_SAMPLE.map((ratio) => Math.min(trace.steps.length - 1, Math.floor((trace.steps.length - 1) * ratio)))),
        ];

        for (const panel of panels) {
          let resolved = false;
          for (const index of sampleIndices) {
            const step = trace.steps[index];
            const scene = buildPanel({
              step,
              index,
              objects: view.objectAt(index),
              spec: panel,
              focus: buildFocus(step),
              changes: EMPTY_CHANGES,
            });
            if (scene.nodes.length > 0) resolved = true;
            checkScene(scene);
          }
          // 链表/树在初始化前可能为空，只要有一个采样点可见即可
          expect(resolved, `面板 ${panel.id}（${panel.kind}）在所有采样步骤都不可见`).toBe(true);
        }
      });
    }
  },
);

describe('语法烟雾', () => {
  it('每条算法源码都能被解释器解析并执行', () => {
    for (const meta of ALGORITHMS) {
      const { trace } = runAlgorithm(meta);
      expect(trace.error, `${meta.id} 运行失败`).toBeUndefined();
    }
  });
});
