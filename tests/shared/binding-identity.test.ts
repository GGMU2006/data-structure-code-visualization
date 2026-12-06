import { describe, expect, it } from 'vitest';
import type { Obj, Step, Trace } from '@shared/trace';
import { graphBindingFromTrace, treeBindingFromTrace } from '@shared/binding';

/**
 * S1-R05-F1：variableBindingId 必须贯穿当前/历史对象查找。
 * 所有断言都落到「最终绑定的对象 id + 内容」，而不是「没有抛错」。
 */

const prim = (v: string, t = 'int') => ({ k: 'prim' as const, t, v });
const ref = (id: number) => ({ k: 'ref' as const, id });

function nodeObj(id: number, value: number, left: number | null = null, right: number | null = null): Obj {
  return {
    id,
    ver: 1,
    kind: 'node',
    type: 'Node',
    alive: true,
    fields: {
      val: prim(String(value)),
      left: left === null ? prim('nullptr', 'Node*') : ref(left),
      right: right === null ? prim('nullptr', 'Node*') : ref(right),
    },
  };
}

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

/** 同一 main 帧里两个同名 root，bindingId 分别指向不同节点。 */
const sameFrame = trace([
  step(
    0,
    [
      { name: 'root', bindingId: 'outer', scope: 'local', val: ref(1) },
      { name: 'root', bindingId: 'inner', scope: 'local', val: ref(2) },
    ],
    [nodeObj(1, 10, null, null), nodeObj(2, 20, null, null)],
  ),
]);

describe('S1-R05 变量身份传播', () => {
  it('同帧同名变量按 bindingId 绑定到各自对象', () => {
    const inner = treeBindingFromTrace(sameFrame, 0, {
      entry: 'editor',
      runId: 'same-frame',
      variable: 'root',
      variableBindingId: 'inner',
    });
    expect(inner.rootId).toBe('2');
    expect(inner.snapshot.nodes).toHaveLength(1);
    expect(inner.snapshot.nodes[0]?.label).toBe('20');
    expect(inner.status).toBe('current');

    const outer = treeBindingFromTrace(sameFrame, 0, {
      entry: 'editor',
      runId: 'same-frame',
      variable: 'root',
      variableBindingId: 'outer',
    });
    expect(outer.rootId).toBe('1');
    expect(outer.snapshot.nodes[0]?.label).toBe('10');
  });

  it('图绑定同样保留身份，不按名字重新解析', () => {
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
    const g2: Obj = {
      id: 12,
      ver: 1,
      kind: 'matrix',
      type: 'int[][]',
      alive: true,
      rows: [
        [prim('0'), prim('0')],
        [prim('0'), prim('0')],
      ],
    };
    const fixture = trace([
      step(
        0,
        [
          { name: 'g', bindingId: 'ga', scope: 'local', val: ref(11) },
          { name: 'g', bindingId: 'gb', scope: 'local', val: ref(12) },
        ],
        [g1, g2],
      ),
    ]);
    const directed = graphBindingFromTrace(fixture, 0, {
      entry: 'editor',
      runId: 'graph-identity',
      variable: 'g',
      variableBindingId: 'ga',
      n: 2,
      directed: true,
    });
    expect(directed.snapshot.edges.map((edge) => `${edge.source}->${edge.target}`)).toEqual(['0->1', '1->0']);
    const empty = graphBindingFromTrace(fixture, 0, {
      entry: 'editor',
      runId: 'graph-identity',
      variable: 'g',
      variableBindingId: 'gb',
      n: 2,
      directed: true,
    });
    expect(empty.snapshot.edges).toHaveLength(0);
    expect(empty.snapshot.nodes).toHaveLength(2);
  });

  it('跨帧同名 + 历史跳步：指定身份只回溯自身，不换成当前同名变量', () => {
    const fixture = trace([
      step(0, [{ name: 'root', bindingId: 'keep', scope: 'local', val: ref(5) }], [nodeObj(5, 100)]),
      step(1, [{ name: 'other', bindingId: 'o1', scope: 'local', val: prim('1') }], []),
      step(2, [{ name: 'root', bindingId: 'fresh', scope: 'local', val: ref(6) }], [nodeObj(6, 200)]),
    ]);
    const historical = treeBindingFromTrace(fixture, 2, {
      entry: 'editor',
      runId: 'jump',
      variable: 'root',
      variableBindingId: 'keep',
    });
    expect(historical.status).toBe('historical');
    expect(historical.requestedStep).toBe(2);
    expect(historical.rootId).toBe('5');
    expect(historical.snapshot.nodes[0]?.label).toBe('100');
    expect(historical.source.stepId).toBe('jump:0');

    const current = treeBindingFromTrace(fixture, 2, {
      entry: 'editor',
      runId: 'jump',
      variable: 'root',
      variableBindingId: 'fresh',
    });
    expect(current.status).toBe('current');
    expect(current.rootId).toBe('6');
    expect(current.snapshot.nodes[0]?.label).toBe('200');
  });

  it('指定 bindingId 不存在时明确失败，不回退到同名变量', () => {
    expect(() =>
      treeBindingFromTrace(sameFrame, 0, {
        entry: 'editor',
        runId: 'missing',
        variable: 'root',
        variableBindingId: 'missing',
      }),
    ).toThrow(/bindingId=missing/);
    expect(() =>
      graphBindingFromTrace(sameFrame, 0, {
        entry: 'editor',
        runId: 'missing',
        variable: 'root',
        variableBindingId: 'missing',
        n: 2,
      }),
    ).toThrow(/bindingId=missing/);
  });

  it('bindingId 与变量名不一致时拒绝绑定', () => {
    const fixture = trace([step(0, [{ name: 'root', bindingId: 'b1', scope: 'local', val: ref(1) }], [nodeObj(1, 10)])]);
    expect(() =>
      treeBindingFromTrace(fixture, 0, {
        entry: 'editor',
        runId: 'mismatch',
        variable: 'other',
        variableBindingId: 'b1',
      }),
    ).toThrow(/对应变量 root/);
  });

  it('当前引用失效时报错，指定身份也不回退历史', () => {
    const fixture = trace([
      step(0, [{ name: 'root', bindingId: 'keep', scope: 'local', val: ref(5) }], [nodeObj(5, 100)]),
      step(1, [{ name: 'root', bindingId: 'keep', scope: 'local', val: ref(6) }], []),
    ]);
    expect(() =>
      treeBindingFromTrace(fixture, 1, {
        entry: 'editor',
        runId: 'dead-ref',
        variable: 'root',
        variableBindingId: 'keep',
      }),
    ).toThrow(/不可读取|失效/);
  });

  it('未指定身份时保留原有的同名消歧与歧义诊断', () => {
    expect(() => treeBindingFromTrace(sameFrame, 0, { entry: 'editor', runId: 'amb', variable: 'root' })).toThrow(
      /多个同名绑定/,
    );
  });

  it('Binding 暴露实际解析到的绑定身份，供保存配置后精确重绑', () => {
    const inner = treeBindingFromTrace(sameFrame, 0, {
      entry: 'editor',
      runId: 'identity',
      variable: 'root',
      variableBindingId: 'inner',
    });
    expect(inner.variableBindingId).toBe('inner');
    const outer = treeBindingFromTrace(sameFrame, 0, {
      entry: 'editor',
      runId: 'identity',
      variable: 'root',
      variableBindingId: 'outer',
    });
    expect(outer.variableBindingId).toBe('outer');

    // 历史参考也保留当时的身份
    const historical = trace([
      step(0, [{ name: 'root', bindingId: 'keep', scope: 'local', val: ref(5) }], [nodeObj(5, 100)]),
      step(1, [], []),
    ]);
    const jump = treeBindingFromTrace(historical, 1, { entry: 'editor', runId: 'jump', variable: 'root' });
    expect(jump.status).toBe('historical');
    expect(jump.variableBindingId).toBe('keep');

    // 当前空根没有对象，但仍保留变量身份
    const empty = treeBindingFromTrace(
      trace([step(0, [{ name: 'root', bindingId: 'null-b', scope: 'local', val: prim('nullptr', 'Node*') }], [])]),
      0,
      { entry: 'editor', runId: 'empty', variable: 'root' },
    );
    expect(empty.status).toBe('empty');
    expect(empty.variableBindingId).toBe('null-b');
  });

  it('完全找不到变量时的报错点明“尚未声明或已退出作用域”', () => {
    const fixture = trace([step(0, [], [])]);
    expect(() => treeBindingFromTrace(fixture, 0, { entry: 'editor', runId: 'gone', variable: 'root' })).toThrow(
      /尚未声明或已退出作用域/,
    );
  });
});
