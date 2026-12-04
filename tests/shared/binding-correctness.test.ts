import { describe, expect, it } from 'vitest';
import type { Obj, Step, Trace } from '@shared/trace';
import { graphBindingFromTrace, treeBindingFromTrace } from '@shared/binding';

const prim = (v: string) => ({ k: 'prim' as const, t: 'int', v });

function step(index: number, vars: Step['frames'][number]['vars'], objects: Obj[]): Step {
  return {
    i: index,
    file: 'main.cpp',
    line: index + 1,
    kind: 'line',
    frames: [{ depth: 0, fn: 'main', file: 'main.cpp', line: index + 1, vars }],
    dirty: objects,
    removed: [],
  };
}

function trace(steps: Step[]): Trace {
  return { meta: { language: 'cpp', files: [{ id: 'main.cpp', path: 'main.cpp' }] }, steps };
}

const ref = (id: number) => ({ k: 'ref' as const, id });

describe('Binding 正确性夹具', () => {
  it('无权邻接表 [[2],[],[]] 生成 0 -> 2，而不是 0 -> 0', () => {
    const obj: Obj = {
      id: 1,
      ver: 1,
      kind: 'matrix',
      type: 'vector<vector<int>>',
      alive: true,
      rows: [[prim('2')], [], []],
    };
    const fixture = trace([step(0, [{ name: 'g', val: ref(1), scope: 'local' }], [obj])]);
    const binding = graphBindingFromTrace(fixture, 0, {
      entry: 'editor',
      runId: 'adj',
      variable: 'g',
      representation: 'adjList',
      n: 3,
      directed: true,
    });
    expect(binding.snapshot.edges.map((edge) => `${edge.source}->${edge.target}`)).toEqual(['0->2']);
  });

  it('邻接矩阵保留 9007199254740993 的权重文本', () => {
    const obj: Obj = {
      id: 1,
      ver: 1,
      kind: 'matrix',
      type: 'long long[][]',
      alive: true,
      rows: [[prim('0'), prim('9007199254740993')], [prim('0'), prim('0')]],
    };
    const fixture = trace([step(0, [{ name: 'g', val: ref(1), scope: 'local' }], [obj])]);
    const binding = graphBindingFromTrace(fixture, 0, {
      entry: 'editor',
      runId: 'large',
      variable: 'g',
      n: 2,
      directed: true,
      noEdge: 0,
    });
    expect(binding.snapshot.edges[0]?.weight?.text).toBe('9007199254740993');
  });

  it('当前 root=nullptr 返回 0 节点，不回退到上一帧', () => {
    const node: Obj = {
      id: 2,
      ver: 1,
      kind: 'node',
      type: 'Node',
      alive: true,
      fields: {
        val: prim('7'),
        left: prim('nullptr'),
        right: prim('nullptr'),
      },
    };
    const fixture = trace([
      step(0, [{ name: 'root', val: ref(2), scope: 'local' }], [node]),
      step(1, [{ name: 'root', val: prim('nullptr'), scope: 'local' }], []),
    ]);
    const binding = treeBindingFromTrace(fixture, 1, { entry: 'editor', runId: 'empty', variable: 'root' });
    expect(binding.snapshot.nodes).toHaveLength(0);
    expect(binding.snapshot.roots).toHaveLength(0);
    expect(binding.source.stepId).toBe('empty:1');
    expect(binding.status).toBe('empty');
  });

  it('变量退出作用域时显式标记历史参考，并保留请求步', () => {
    const node: Obj = {
      id: 2,
      ver: 1,
      kind: 'node',
      type: 'Node',
      alive: true,
      fields: { val: prim('7'), left: prim('nullptr'), right: prim('nullptr') },
    };
    const fixture = trace([step(0, [{ name: 'root', val: ref(2), scope: 'local' }], [node]), step(1, [], [])]);
    const binding = treeBindingFromTrace(fixture, 1, { entry: 'editor', runId: 'history', variable: 'root' });
    expect(binding.status).toBe('historical');
    expect(binding.requestedStep).toBe(1);
    expect(binding.source.stepId).toBe('history:0');
    expect(binding.snapshot.nodes).toHaveLength(1);
  });

  it('同名变量取 main 帧，不串到内层调用', () => {
    const mainNode: Obj = {
      id: 2, ver: 1, kind: 'node', type: 'Node', alive: true,
      fields: { val: prim('10'), left: prim('nullptr'), right: prim('nullptr') },
    };
    const innerNode: Obj = {
      id: 3, ver: 1, kind: 'node', type: 'Node', alive: true,
      fields: { val: prim('20'), left: prim('nullptr'), right: prim('nullptr') },
    };
    const shadowStep: Step = {
      i: 0, file: 'main.cpp', line: 1, kind: 'line',
      frames: [
        { depth: 0, fn: 'main', file: 'main.cpp', line: 1, vars: [{ name: 'root', val: ref(2), scope: 'local' }] },
        { depth: 1, fn: 'helper', file: 'main.cpp', line: 1, vars: [{ name: 'root', val: ref(3), scope: 'local' }] },
      ],
      dirty: [mainNode, innerNode], removed: [],
    };
    const binding = treeBindingFromTrace(trace([shadowStep]), 0, { entry: 'editor', runId: 'shadow', variable: 'root' });
    expect(binding.snapshot.nodes.find((node) => node.id === binding.snapshot.roots[0])?.label).toBe('10');
    expect(binding.snapshot.nodes).toHaveLength(1);
  });

  it('当前引用指向不存在对象时明确失败，不回退历史', () => {
    const fixture = trace([step(0, [], []), step(1, [{ name: 'root', val: ref(99), scope: 'local' }], [])]);
    expect(() => treeBindingFromTrace(fixture, 1, { entry: 'editor', runId: 'invalid', variable: 'root' })).toThrow(/不可读取|失效/);
  });

  it('图变量退出作用域时显式标记历史参考', () => {
    const obj: Obj = {
      id: 3,
      ver: 1,
      kind: 'matrix',
      type: 'int[][]',
      alive: true,
      rows: [[prim('0'), prim('1')], [prim('1'), prim('0')]],
    };
    const fixture = trace([step(0, [{ name: 'g', val: ref(3), scope: 'local' }], [obj]), step(1, [], [])]);
    const binding = graphBindingFromTrace(fixture, 1, {
      entry: 'editor',
      runId: 'history-g',
      variable: 'g',
      n: 2,
      directed: false,
      noEdge: 0,
    });
    expect(binding.status).toBe('historical');
    expect(binding.requestedStep).toBe(1);
    expect(binding.source.stepId).toBe('history-g:0');
  });
});
