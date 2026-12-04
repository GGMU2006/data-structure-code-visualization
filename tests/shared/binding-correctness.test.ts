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
  });
});
