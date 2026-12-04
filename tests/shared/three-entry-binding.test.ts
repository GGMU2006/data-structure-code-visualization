import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import { PROBLEM_MAP } from '@content/problems';
import { runC } from '@engine/cinterp';
import { bindingScene, graphBindingFromTrace, treeBindingFromTrace } from '@shared/binding';

const GRAPH_INPUT = '4 3\n0 1 1\n1 2 1\n0 2 1';

function traceFor(files: Record<string, string>, entry: string, stdin: string) {
  return runC({
    files: Object.entries(files).map(([path, source]) => ({ id: path, path, source })),
    entry,
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 8000 },
  });
}

function topology(trace: ReturnType<typeof traceFor>, entry: 'course' | 'editor' | 'problem', runId: string, source: 'course' | 'problem') {
  const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
    entry,
    runId,
    variable: 'G',
    n: 4,
    directed: false,
    noEdge: 0,
  });
  return {
    nodes: binding.snapshot.nodes.map((node) => node.label).sort(),
    edges: binding.snapshot.edges
      .map((edge) => [edge.source, edge.target].sort().join('-') + `:${edge.weight?.text ?? ''}`)
      .sort(),
    directed: binding.directed,
    runId: binding.source.runId,
    stepId: binding.source.stepId,
    source,
  };
}

describe('三入口同一张图的数据一致性', () => {
  it('课程、题库、编辑器使用同一 4 点 3 边含孤立点图，节点/边/方向一致', () => {
    const courseMeta = getAlgorithm('graph/adj-matrix')!;
    const course = traceFor(courseMeta.files, courseMeta.entry, GRAPH_INPUT);
    const problem = PROBLEM_MAP.get('eoj-1816')!;
    const problemTrace = traceFor({ 'main.cpp': problem.solution!.code }, 'main.cpp', problem.samples[0].input);
    const editor = traceFor(courseMeta.files, courseMeta.entry, GRAPH_INPUT);

    const courseTopology = topology(course, 'course', 'course-3', 'course');
    const problemTopology = topology(problemTrace, 'problem', 'problem-3', 'problem');
    const editorTopology = topology(editor, 'editor', 'editor-3', 'course');

    expect(courseTopology.nodes).toEqual(['0', '1', '2', '3']);
    expect(problemTopology.nodes).toEqual(courseTopology.nodes);
    expect(editorTopology.nodes).toEqual(courseTopology.nodes);
    expect(problemTopology.edges).toEqual(courseTopology.edges);
    expect(editorTopology.edges).toEqual(courseTopology.edges);
    expect(courseTopology.edges.some((edge) => edge.startsWith('3-') || edge.endsWith('-3:1'))).toBe(false);
    expect(problemTopology.nodes).toContain('3');
    expect(editorTopology.nodes).toContain('3');
    expect(problemTopology.directed).toBe(false);
    expect(editorTopology.directed).toBe(false);
    expect(new Set([courseTopology.runId, problemTopology.runId, editorTopology.runId]).size).toBe(3);
    for (const item of [courseTopology, problemTopology, editorTopology]) {
      expect(item.stepId).toMatch(/^[^:]+:\d+$/);
    }
  });
it('课程、题库、编辑器使用同一棵 3 节点指针树，根/左右一致', () => {
    const courseMeta = getAlgorithm('tree/inorder')!;
    const course = traceFor(courseMeta.files, courseMeta.entry, '1 -1 2 3 -1 -1 -1');
    const problem = PROBLEM_MAP.get('lc-94')!;
    const problemTrace = traceFor({ 'main.cpp': problem.solution!.code }, 'main.cpp', problem.samples[0].animationInput!);
    const editor = traceFor({ 'main.cpp': problem.solution!.code }, 'main.cpp', problem.samples[0].animationInput!);
    const collect = (trace: ReturnType<typeof traceFor>, entry: 'course' | 'problem' | 'editor', leftField?: string, rightField?: string) => {
      const binding = treeBindingFromTrace(trace, trace.steps.length - 1, { entry, runId: `${entry}-tree`, variable: 'root', leftField, rightField });
      const root = binding.snapshot.nodes.find((node) => node.id === binding.snapshot.roots[0]);
      const findLabel = (id: string | undefined) => binding.snapshot.nodes.find((node) => node.id === id)?.label;
      return {
        labels: binding.snapshot.nodes.map((node) => node.label).sort(),
        root: root?.label,
        left: findLabel(root?.left),
        right: findLabel(root?.right),
        nodes: binding.snapshot.nodes.length,
        runId: binding.source.runId,
      };
    };
    const courseTree = collect(course, 'course', 'lchild', 'rchild');
    const problemTree = collect(problemTrace, 'problem');
    const editorTree = collect(editor, 'editor');
    expect(courseTree.root).toBe('1');
    expect(courseTree.left).toBeUndefined();
    expect(courseTree.right).toBe('2');
    expect(courseTree.nodes).toBe(3);
    expect(problemTree.labels).toEqual(courseTree.labels);
    expect(problemTree.root).toBe(courseTree.root);
    expect(problemTree.left).toBe(courseTree.left);
    expect(problemTree.right).toBe(courseTree.right);
    expect(editorTree.root).toBe('1');
    expect(editorTree.left).toBeUndefined();
    expect(editorTree.right).toBe('2');
    expect(editorTree.nodes).toBe(3);
    expect(new Set([courseTree.runId, problemTree.runId, editorTree.runId]).size).toBe(3);
  });

  it('同一 run 内前进后退 stepId 稳定，拓扑不变时 Scene 不漂移', () => {
    const graphMeta = getAlgorithm('graph/adj-matrix')!;
    const graphTrace = traceFor(graphMeta.files, graphMeta.entry, GRAPH_INPUT);
    const graphAt = (index: number) =>
      graphBindingFromTrace(graphTrace, index, {
        entry: 'course',
        runId: 'stable-graph',
        variable: 'G',
        n: 3,
        directed: false,
        noEdge: 0,
      });
    const graphA = graphAt(80);
    const graphB = graphAt(85);
    const graphBack = graphAt(80);
    expect(graphA.source.stepId).toBe('stable-graph:80');
    expect(graphB.source.stepId).toBe('stable-graph:85');
    expect(graphBack.source.stepId).toBe(graphA.source.stepId);
    expect(JSON.stringify(bindingScene(graphBack))).toBe(JSON.stringify(bindingScene(graphA)));

    const treeMeta = getAlgorithm('tree/inorder')!;
    const treeTrace = traceFor(treeMeta.files, treeMeta.entry, '1 -1 2 3 -1 -1 -1');
    const treeAt = (index: number) =>
      treeBindingFromTrace(treeTrace, index, {
        entry: 'course',
        runId: 'stable-tree',
        variable: 'root',
        leftField: 'lchild',
        rightField: 'rchild',
      });
    const treeEnd = treeTrace.steps.length - 1;
    const treeA = treeAt(treeEnd);
    const treeB = treeAt(treeEnd - 8);
    const treeBack = treeAt(treeEnd - 8);
    expect(treeBack.source.stepId).toBe(treeB.source.stepId);
    expect(JSON.stringify(bindingScene(treeBack))).toBe(JSON.stringify(bindingScene(treeB)));
    expect(treeA.source.runId).toBe(treeB.source.runId);
  });
});
