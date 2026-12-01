import { describe, expect, it } from 'vitest';
import type { Scene, SceneNode } from '@shared/scene';
import type { PanelSpec } from '@shared/scene';
import { createTraceView } from '@shared/trace';
import { createDemoTrace } from '@/player/demo';
import { buildFocus } from '@/viz/focus';
import { buildPanel } from '@/viz/buildPanel';
import { EMPTY_CHANGES } from '@/viz/changes';

function assertScene(scene: Scene, spec: PanelSpec, index: number): void {
  expect(scene.width).toBeGreaterThan(0);
  expect(scene.height).toBeGreaterThan(0);
  expect(Number.isFinite(scene.width)).toBe(true);
  expect(Number.isFinite(scene.height)).toBe(true);
  expect(scene.nodes.length).toBeGreaterThan(0);
  const ids = new Set<string>();
  for (const node of scene.nodes) {
    expect(ids.has(node.id), `第 ${index} 步面板 ${spec.id} 出现重复节点 ${node.id}`).toBe(false);
    ids.add(node.id);
    expect(Number.isFinite(node.x)).toBe(true);
    expect(Number.isFinite(node.y)).toBe(true);
    expect(node.x).toBeGreaterThanOrEqual(-1);
    expect(node.y).toBeGreaterThanOrEqual(-1);
    expect(node.x + node.w).toBeLessThanOrEqual(scene.width + 40);
    expect(node.y + node.h).toBeLessThanOrEqual(scene.height + 40);
  }
  for (const edge of scene.edges) {
    expect(ids.has(edge.from), `边 ${edge.id} 的起点不存在`).toBe(true);
    expect(ids.has(edge.to), `边 ${edge.id} 的终点不存在`).toBe(true);
  }
}

describe('scene builders', () => {
  const demo = createDemoTrace();
  const view = createTraceView(demo.trace);
  const sampleIndices = [0, Math.floor(demo.trace.steps.length / 2), demo.trace.steps.length - 1];

  it('renders the demo array panel at every sampled step', () => {
    const spec = demo.panels[0];
    for (const index of sampleIndices) {
      const step = demo.trace.steps[index];
      const scene = buildPanel({
        step,
        index,
        objects: view.objectAt(index),
        spec,
        focus: buildFocus(step),
        changes: EMPTY_CHANGES,
      });
      assertScene(scene, spec, index);
      if (index === 0) {
        expect(scene.nodes.filter((node: SceneNode) => node.shape === 'bar')).toHaveLength(5);
      }
    }
  });

  it('highlights compared cells when focus is present', () => {
    const spec = demo.panels[0];
    const compareIndex = demo.trace.steps.findIndex((step) => step.explain?.kind === 'compare');
    expect(compareIndex).toBeGreaterThan(0);
    const step = demo.trace.steps[compareIndex];
    const scene = buildPanel({ step, index: compareIndex, objects: view.objectAt(compareIndex), spec, focus: buildFocus(step), changes: EMPTY_CHANGES });
    const highlighted = scene.nodes.filter((node) => node.state === 'compare' || node.state === 'focus');
    expect(highlighted.length).toBeGreaterThan(0);
  });

  it('renders the call stack panel with variable lines', () => {
    const spec: PanelSpec = { id: 'frames', kind: 'frames', label: '调用栈', options: {} };
    const scene = buildPanel({ step: demo.trace.steps[3], index: 3, objects: view.objectAt(3), spec, focus: buildFocus(demo.trace.steps[3]), changes: EMPTY_CHANGES });
    assertScene(scene, spec, 3);
    const frame = scene.nodes.find((node) => node.shape === 'frame');
    expect(frame?.label).toBe('main()');
    expect(frame?.lines?.length).toBeGreaterThan(0);
  });
});
