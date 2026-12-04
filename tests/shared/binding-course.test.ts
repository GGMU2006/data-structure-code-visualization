import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';
import { graphBindingFromTrace, treeBindingFromTrace, bindingScene } from '@shared/binding';

function run(id: string, stdin: string) {
  const meta = getAlgorithm(id)!;
  return runC({
    files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
    entry: meta.entry,
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 8000 },
  });
}

describe('课程入口真实 trace -> Binding', () => {
  it('adj-matrix 的 preset 生成 6 点 8 边 GraphBinding', () => {
    const meta = getAlgorithm('graph/adj-matrix')!;
    const input = meta.input!.presets[meta.input!.defaultIndex ?? 0].text;
    const trace = run('graph/adj-matrix', input);
    const index = trace.steps.length - 1;
    const binding = graphBindingFromTrace(trace, index, {
      entry: 'course',
      runId: 'course-adj-matrix',
      variable: 'G',
      n: 6,
      directed: false,
      noEdge: 0,
    });
    expect(binding.source.entry).toBe('course');
    expect(binding.source.stepId).toMatch(/^course-adj-matrix:\d+$/);
    expect(binding.source.stepId).not.toBe(`course-adj-matrix:${index}`);
    expect(binding.snapshot.nodes).toHaveLength(6);
    expect(binding.snapshot.edges).toHaveLength(8);
    expect(bindingScene(binding).nodes).toHaveLength(6);
  });

  it('adj-list 的 edgeList 能归一为 GraphBinding', () => {
    const meta = getAlgorithm('graph/adj-list')!;
    const input = meta.input!.presets[meta.input!.defaultIndex ?? 0].text;
    const trace = run('graph/adj-list', input);
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'course',
      runId: 'course-adj-list',
      variable: 'E',
      representation: 'edgeList',
      n: Number(input.split(/\s+/)[0]),
      directed: false,
      uField: 'u',
      vField: 'v',
      wField: 'w',
    });
    expect(binding.snapshot.nodes.length).toBeGreaterThan(0);
    expect(binding.snapshot.edges.length).toBeGreaterThan(0);
    expect(binding.representation).toBe('edgeList');
  });

  it('dijkstra 的 directed matrix 保留方向', () => {
    const meta = getAlgorithm('graph/dijkstra')!;
    const input = meta.input!.presets[meta.input!.defaultIndex ?? 0].text;
    const trace = run('graph/dijkstra', input);
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'course',
      runId: 'course-dijkstra',
      variable: 'G',
      n: Number(input.split(/\s+/)[0]),
      directed: true,
      noEdge: 0,
    });
    expect(binding.directed).toBe(true);
    expect(binding.snapshot.edges.length).toBeGreaterThan(0);
    expect(binding.snapshot.edges.every((edge) => edge.directed)).toBe(true);
  });

  it('inorder 的 preset 生成 6 节点 TreeBinding，lchild/rchild 保留', () => {
    const meta = getAlgorithm('tree/inorder')!;
    const input = meta.input!.presets[meta.input!.defaultIndex ?? 0].text;
    const trace = run('tree/inorder', input);
    const index = trace.steps.length - 1;
    const binding = treeBindingFromTrace(trace, index, {
      entry: 'course',
      runId: 'course-inorder',
      variable: 'root',
      leftField: 'lchild',
      rightField: 'rchild',
    });
    expect(binding.snapshot.nodes).toHaveLength(6);
    expect(binding.snapshot.roots).toHaveLength(1);
    expect(binding.snapshot.nodes.find((node) => node.id === binding.snapshot.roots[0])?.label).toBe('1');
    expect(bindingScene(binding).nodes).toHaveLength(6);
  });
});
