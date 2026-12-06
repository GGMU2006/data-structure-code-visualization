import { describe, expect, it } from 'vitest';
import type { Obj, Step, Trace } from '@shared/trace';
import { FALLBACK_NOTICE, resolveEditorBinding } from '@/editor/bindingResolve';
import type { EditorBindingConfig } from '@/editor/bindingConfig';

/**
 * S2-01（S1 结案遗留 D.1）：保存配置里的 bindingId 优先；身份失效按名唯一回退并标注；
 * 同名歧义明确报错；与身份无关的失败（对象失效）不降级。
 */

const prim = (v: string, t = 'int') => ({ k: 'prim' as const, t, v });
const ref = (id: number) => ({ k: 'ref' as const, id });

function nodeObj(id: number, value: number, left: number | null = null): Obj {
  return {
    id,
    ver: 1,
    kind: 'node',
    type: 'Node',
    alive: true,
    fields: {
      val: prim(String(value)),
      left: left === null ? prim('nullptr', 'Node*') : ref(left),
      right: prim('nullptr', 'Node*'),
    },
  };
}

/** 两个调用帧各有一个 root：main(b1) / walk(b4)。 */
const twoFrames = (index = 15): Step => ({
  i: index,
  file: 'main.cpp',
  line: index + 1,
  kind: 'line',
  frames: [
    {
      depth: 0,
      fn: 'main',
      file: 'main.cpp',
      line: 16,
      vars: [
        { name: 'root', bindingId: 'b1', scope: 'local', val: ref(1) },
        { name: 'child', bindingId: 'b2', scope: 'local', val: ref(2) },
      ],
    },
    {
      depth: 1,
      fn: 'walk',
      file: 'main.cpp',
      line: 6,
      vars: [{ name: 'root', bindingId: 'b4', scope: 'local', val: ref(3) }],
    },
  ],
  dirty: [nodeObj(1, 1, 2), nodeObj(2, 2), nodeObj(3, 9)],
  removed: [],
});

/** 只有 main 一帧：root 名字唯一。 */
const singleFrame = (index = 3): Step => ({
  i: index,
  file: 'main.cpp',
  line: index + 1,
  kind: 'line',
  frames: [
    {
      depth: 0,
      fn: 'main',
      file: 'main.cpp',
      line: 4,
      vars: [{ name: 'root', bindingId: 'b1', scope: 'local', val: ref(1) }],
    },
  ],
  dirty: [nodeObj(1, 1), nodeObj(2, 2)],
  removed: [],
});

function trace(steps: Step[]): Trace {
  return { meta: { language: 'cpp', files: [{ id: 'main.cpp', path: 'main.cpp' }] }, steps };
}

const treeConfig = (variableBindingId?: string): EditorBindingConfig => ({
  kind: 'tree',
  variable: 'root',
  variableBindingId,
  leftField: 'left',
  rightField: 'right',
});

const options = { entry: 'editor' as const, runId: 'r' };

describe('S2-01 保存配置的身份解析与降级', () => {
  it('身份有效：同名跨帧仍绑定到配置里的那个容器', () => {
    const resolution = resolveEditorBinding(trace([twoFrames()]), 0, treeConfig('b1'), options);
    expect(resolution.error).toBeNull();
    expect(resolution.fallback).toBe(false);
    expect(resolution.binding?.variableBindingId).toBe('b1');
    expect(resolution.binding?.kind).toBe('tree');
    if (resolution.binding?.kind === 'tree') {
      expect(resolution.binding.rootId).toBe('1');
      expect(resolution.binding.snapshot.nodes.map((node) => node.label)).toEqual(['1', '2']);
      expect(resolution.binding.status).toBe('current');
    }
    // 另一个同名身份也能各自取到自己的容器
    const other = resolveEditorBinding(trace([twoFrames()]), 0, treeConfig('b4'), options);
    expect(other.binding?.variableBindingId).toBe('b4');
    if (other.binding?.kind === 'tree') expect(other.binding.snapshot.nodes.map((node) => node.label)).toEqual(['9']);
  });

  it('身份失效但名字唯一：按名回退，并给出“按名称回退”提示', () => {
    const resolution = resolveEditorBinding(trace([singleFrame()]), 0, treeConfig('b9'), options);
    expect(resolution.error).toBeNull();
    expect(resolution.fallback).toBe(true);
    expect(resolution.notice).toBe(FALLBACK_NOTICE);
    expect(resolution.binding?.variable).toBe('root');
    expect(resolution.binding?.variableBindingId).toBe('b1');
  });

  it('身份失效且同名歧义：明确报错并提示重新选择，不静默错绑', () => {
    const resolution = resolveEditorBinding(trace([twoFrames()]), 0, treeConfig('b9'), options);
    expect(resolution.binding).toBeNull();
    expect(resolution.fallback).toBe(false);
    expect(resolution.error).toMatch(/多个调用帧|多个同名绑定/);
    expect(resolution.error).toMatch(/请重新选择结构后保存配置/);
  });

  it('旧配置没有身份且同名歧义：同样明确报错', () => {
    const resolution = resolveEditorBinding(trace([twoFrames()]), 0, treeConfig(undefined), options);
    expect(resolution.binding).toBeNull();
    expect(resolution.error).toMatch(/多个调用帧|多个同名绑定/);
  });

  it('身份有效但对象失效：不降级、不换同名对象', () => {
    const step: Step = {
      i: 1,
      file: 'main.cpp',
      line: 2,
      kind: 'line',
      frames: [
        {
          depth: 0,
          fn: 'main',
          file: 'main.cpp',
          line: 2,
          vars: [{ name: 'root', bindingId: 'b1', scope: 'local', val: ref(99) }],
        },
      ],
      dirty: [],
      removed: [],
    };
    const resolution = resolveEditorBinding(trace([step]), 0, treeConfig('b1'), options);
    expect(resolution.binding).toBeNull();
    expect(resolution.fallback).toBe(false);
    expect(resolution.error).toMatch(/不可读取|失效/);
  });

  it('图配置同样按身份解析，且暴露 variableBindingId', () => {
    const g1: Obj = {
      id: 11,
      ver: 1,
      kind: 'matrix',
      type: 'int[][]',
      alive: true,
      rows: [
        [prim('0'), prim('1')],
        [prim('1'), prim('0')],
      ],
    };
    const g2: Obj = { ...g1, id: 12, rows: [ [prim('0'), prim('0')], [prim('0'), prim('0')] ] };
    const step: Step = {
      i: 0,
      file: 'main.cpp',
      line: 1,
      kind: 'line',
      frames: [
        {
          depth: 0,
          fn: 'main',
          file: 'main.cpp',
          line: 1,
          vars: [
            { name: 'g', bindingId: 'ga', scope: 'local', val: ref(11) },
            { name: 'g', bindingId: 'gb', scope: 'local', val: ref(12) },
          ],
        },
      ],
      dirty: [g1, g2],
      removed: [],
    };
    const resolution = resolveEditorBinding(trace([step]), 0, { kind: 'graph', variable: 'g', variableBindingId: 'ga', directed: true }, options);
    expect(resolution.error).toBeNull();
    expect(resolution.binding?.variableBindingId).toBe('ga');
    if (resolution.binding?.kind === 'graph') {
      expect(resolution.binding.snapshot.edges.map((edge) => `${edge.source}->${edge.target}`)).toEqual(['0->1', '1->0']);
    }
  });

  it('图的 n 以本次运行输入为准，保存的旧 n 只在输入无数字时兜底', () => {
    const matrix = (n: number): Obj => ({
      id: 20 + n,
      ver: 1,
      kind: 'matrix',
      type: `int[${n}][${n}]`,
      alive: true,
      rows: Array.from({ length: n }, (_, row) =>
        Array.from({ length: n }, (_, col) => prim(row === 0 && col === 1 ? '1' : '0')),
      ),
    });
    const step = (obj: Obj): Step => ({
      i: 0,
      file: 'main.cpp',
      line: 1,
      kind: 'line',
      frames: [{ depth: 0, fn: 'main', file: 'main.cpp', line: 1, vars: [{ name: 'G', bindingId: 'b1', scope: 'local', val: ref(obj.id) }] }],
      dirty: [obj],
      removed: [],
    });
    const large = matrix(10);
    const config: EditorBindingConfig = { kind: 'graph', variable: 'G', variableBindingId: 'b1', n: 4, directed: false };

    // 运行输入给了 n=10 → 用 10，而不是保存的 4
    const runtimeWins = resolveEditorBinding(trace([step(large)]), 0, config, { entry: 'editor', runId: 'r', n: 10 });
    expect(runtimeWins.error).toBeNull();
    if (runtimeWins.binding?.kind === 'graph') {
      expect(runtimeWins.binding.n).toBe(10);
      expect(runtimeWins.binding.snapshot.nodes).toHaveLength(10);
    }

    // 输入里没有数字时才退回保存值
    const fallbackToSaved = resolveEditorBinding(trace([step(matrix(4))]), 0, config, { entry: 'editor', runId: 'r', n: undefined });
    expect(fallbackToSaved.error).toBeNull();
    if (fallbackToSaved.binding?.kind === 'graph') {
      expect(fallbackToSaved.binding.n).toBe(4);
    }
  });

  it('边表配置：按 u/v/w 字段绑定并带权重（S2-03）', () => {
    const edge = (id: number, u: number, v: number, w: number): Obj => ({
      id,
      ver: 1,
      kind: 'struct',
      type: 'Edge',
      alive: true,
      fields: { u: prim(String(u)), v: prim(String(v)), w: prim(String(w)) },
    });
    const edgesObj: Obj = {
      id: 10,
      ver: 1,
      kind: 'array',
      type: 'Edge[3]',
      alive: true,
      elems: [ref(11), ref(12), ref(13)],
    };
    const step: Step = {
      i: 0,
      file: 'main.cpp',
      line: 1,
      kind: 'line',
      frames: [
        {
          depth: 0,
          fn: 'main',
          file: 'main.cpp',
          line: 1,
          vars: [{ name: 'edges', bindingId: 'e1', scope: 'local', val: ref(10) }],
        },
      ],
      dirty: [edgesObj, edge(11, 0, 1, 5), edge(12, 1, 2, 7), edge(13, 2, 0, 9)],
      removed: [],
    };
    const config: EditorBindingConfig = {
      kind: 'graph',
      variable: 'edges',
      variableBindingId: 'e1',
      representation: 'edgeList',
      uField: 'u',
      vField: 'v',
      wField: 'w',
      directed: true,
    };
    const resolution = resolveEditorBinding(trace([step]), 0, config, { entry: 'editor', runId: 'r' });
    expect(resolution.error).toBeNull();
    const binding = resolution.binding;
    expect(binding?.kind).toBe('graph');
    if (binding?.kind === 'graph') {
      expect(binding.representation).toBe('edgeList');
      expect(binding.directed).toBe(true);
      expect(binding.snapshot.nodes).toHaveLength(3);
      expect(binding.snapshot.edges.map((item) => `${item.source}->${item.target}:${item.weight?.text ?? ''}`)).toEqual([
        '0->1:5',
        '1->2:7',
        '2->0:9',
      ]);
    }
  });

  it('边表配置缺省字段名时回退 u/v，且无权重字段不带权重', () => {
    const edge = (id: number, u: number, v: number): Obj => ({
      id,
      ver: 1,
      kind: 'struct',
      type: 'Edge',
      alive: true,
      fields: { u: prim(String(u)), v: prim(String(v)) },
    });
    const edgesObj: Obj = { id: 20, ver: 1, kind: 'array', type: 'Edge[1]', alive: true, elems: [ref(21)] };
    const step: Step = {
      i: 0,
      file: 'main.cpp',
      line: 1,
      kind: 'line',
      frames: [{ depth: 0, fn: 'main', file: 'main.cpp', line: 1, vars: [{ name: 'es', bindingId: 'e2', scope: 'local', val: ref(20) }] }],
      dirty: [edgesObj, edge(21, 0, 1)],
      removed: [],
    };
    const config: EditorBindingConfig = { kind: 'graph', variable: 'es', variableBindingId: 'e2', representation: 'edgeList' };
    const resolution = resolveEditorBinding(trace([step]), 0, config, { entry: 'editor', runId: 'r' });
    expect(resolution.error).toBeNull();
    if (resolution.binding?.kind === 'graph') {
      expect(resolution.binding.snapshot.edges).toHaveLength(1);
      expect(resolution.binding.snapshot.edges[0].weight?.text).toBeUndefined();
    }
  });
});
