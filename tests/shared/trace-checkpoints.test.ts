import { describe, expect, it } from 'vitest';
import { createTraceView } from '@shared/trace';
import type { Obj, Step, Trace } from '@shared/trace';

function obj(id: number, value: string, kind: Obj['kind'] = 'vector'): Obj {
  return {
    id,
    ver: Number(value),
    kind,
    type: 'vector<int>',
    elems: [{ k: 'prim', t: 'int', v: value }],
    alive: true,
  };
}

function step(i: number, dirty: Obj[] = [], removed: number[] = []): Step {
  return { i, file: 'main.cpp', line: 1, kind: 'line', frames: [], dirty, removed };
}

function traceOf(steps: Step[]): Trace {
  return {
    meta: { language: 'cpp', files: [{ id: 'main.cpp', path: 'main.cpp' }] },
    steps,
  };
}

describe('E3 TraceView 独立检查点', () => {
  it('跨 63/64、127/128 边界与随机前后跳', () => {
    const steps = Array.from({ length: 200 }, (_, i) => step(i, i === 0 ? [obj(1, '0')] : i === 1 ? [] : [obj(1, String(i))]));
    const view = createTraceView(traceOf(steps));
    const expected = (index: number) => ({ v: String(index) });
    for (const index of [63, 64, 65, 127, 128, 129, 0, 199, 100, 50, 150]) {
      expect(view.objectAt(index).get(1)?.elems?.[0]).toMatchObject(expected(index));
    }
  });

  it('对象删除后重建，检查点边界仍正确', () => {
    const steps: Step[] = [];
    for (let i = 0; i < 150; i += 1) {
      if (i === 70) steps.push(step(i, [], [1]));
      else if (i === 140) steps.push(step(i, [obj(1, '7')]));
      else if (i > 70 && i < 140) steps.push(step(i));
      else steps.push(step(i, i === 0 ? [obj(1, '0')] : [obj(1, String(i))]));
    }
    const view = createTraceView(traceOf(steps));
    expect(view.objectAt(69).get(1)).toBeDefined();
    expect(view.objectAt(70).get(1)).toBeUndefined();
    expect(view.objectAt(139).get(1)).toBeUndefined();
    expect(view.objectAt(140).get(1)?.elems?.[0]).toMatchObject({ v: '7' });
    expect(view.objectAt(149).get(1)?.elems?.[0]).toMatchObject({ v: '149' });
  });

  it('旧扁平 matrix（无 rowIds）保持读取，后续跳步不修改旧快照', () => {
    const matrix: Obj = {
      id: 2,
      ver: 1,
      kind: 'matrix',
      type: 'vector<vector<int>>',
      rows: [[{ k: 'prim', t: 'int', v: '1' }], [{ k: 'prim', t: 'int', v: '2' }]],
      alive: true,
    };
    const steps = [step(0, [matrix]), step(1, [obj(1, '1')]), step(2, [obj(1, '2')])];
    const view = createTraceView(traceOf(steps));
    const before = view.objectAt(0).get(2);
    view.objectAt(2);
    const after = view.objectAt(0).get(2);
    expect(before?.rows).toEqual(after?.rows);
    expect(after?.rowIds).toBeUndefined();
  });

  it('长轨迹首次远跳与命中检查点后的耗时', () => {
    const count = 300;
    const initial = Array.from({ length: count }, (_, index) => obj(index + 1, '0'));
    const steps: Step[] = [step(0, initial)];
    for (let i = 1; i < 10000; i += 1) {
      const id = (i % count) + 1;
      steps.push(step(i, [obj(id, String(i))]));
    }
    const view = createTraceView(traceOf(steps));
    const firstStart = performance.now();
    expect(view.objectAt(9999).get(9999 % count + 1)?.elems?.[0]).toMatchObject({ v: '9999' });
    const firstMs = performance.now() - firstStart;
    const hitStart = performance.now();
    expect(view.objectAt(9998).get(9998 % count + 1)?.elems?.[0]).toMatchObject({ v: '9998' });
    const hitMs = performance.now() - hitStart;
    expect(firstMs).toBeLessThan(10000);
    expect(hitMs).toBeLessThan(2000);
    console.log(JSON.stringify({ steps: 10000, objects: count, firstFarJumpMs: Math.round(firstMs), checkpointHitMs: Math.round(hitMs) }));
  });
});
