import { describe, expect, it } from 'vitest';
import { bindingCandidates, candidateKey, findCandidate, initialCandidateKey } from '@/editor/bindingCandidates';
import type { Obj, Step } from '@shared/trace';

const obj = (id: number, kind: Obj['kind'], type: string): Obj => ({ id, ver: 1, kind, type, alive: true });

function stepWith(frames: Step['frames'], objects: Map<number, Obj>): Step {
  return {
    i: 0,
    file: 'main.cpp',
    line: 1,
    kind: 'line',
    frames,
    dirty: [...objects.values()],
    removed: [],
  };
}

describe('S2-03 手动绑定候选变量', () => {
  it('只列出当前步可绑定的引用对象，并带绑定身份', () => {
    const objects = new Map<number, Obj>([
      [1, obj(1, 'matrix', 'int[4][4]')],
      [2, obj(2, 'array', 'Edge[4]')],
      [3, obj(3, 'struct', 'Edge')],
    ]);
    const step = stepWith(
      [
        {
          depth: 0,
          fn: 'main',
          file: 'main.cpp',
          line: 1,
          vars: [
            { name: 'G', bindingId: 'b1', scope: 'local', val: { k: 'ref', id: 1 } },
            { name: 'edges', bindingId: 'b2', scope: 'local', val: { k: 'ref', id: 2 } },
            { name: 'n', bindingId: 'b3', scope: 'local', val: { k: 'prim', v: '4', t: 'int' } },
            { name: 'gone', bindingId: 'b4', scope: 'local', val: { k: 'ref', id: 99 } },
          ],
        },
      ],
      objects,
    );
    expect(bindingCandidates(step, objects)).toEqual([
      { name: 'G', bindingId: 'b1', objId: 1, objKind: 'matrix', type: 'int[4][4]' },
      { name: 'edges', bindingId: 'b2', objId: 2, objKind: 'array', type: 'Edge[4]' },
    ]);
  });

  it('同名变量按绑定身份各列一条，去掉重复', () => {
    const objects = new Map<number, Obj>([
      [1, obj(1, 'matrix', 'int[2][2]')],
      [2, obj(2, 'matrix', 'int[2][2]')],
    ]);
    const step = stepWith(
      [
        {
          depth: 0,
          fn: 'main',
          file: 'main.cpp',
          line: 1,
          vars: [
            { name: 'g', bindingId: 'a', scope: 'local', val: { k: 'ref', id: 1 } },
            { name: 'g', bindingId: 'a', scope: 'local', val: { k: 'ref', id: 1 } },
          ],
        },
        {
          depth: 1,
          fn: 'walk',
          file: 'main.cpp',
          line: 1,
          vars: [{ name: 'g', bindingId: 'b', scope: 'local', val: { k: 'ref', id: 2 } }],
        },
      ],
      objects,
    );
    expect(bindingCandidates(step, objects).map((item) => `${item.name}:${item.bindingId}`)).toEqual(['g:a', 'g:b']);
  });

  it('没有步/没有对象时返回空', () => {
    expect(bindingCandidates(null, new Map())).toEqual([]);
  });
  it('同名跨帧按身份取候选：选 b4 不会落回 b1', () => {
    const candidates = [
      { name: 'root', bindingId: 'b1', objId: 1, objKind: 'node', type: 'Node' },
      { name: 'root', bindingId: 'b4', objId: 4, objKind: 'node', type: 'Node' },
    ];
    expect(candidateKey(candidates[0])).toBe('root#b1');
    expect(candidateKey(candidates[1])).toBe('root#b4');
    expect(findCandidate(candidates, 'root#b4')?.bindingId).toBe('b4');
    expect(findCandidate(candidates, 'root#b1')?.bindingId).toBe('b1');
    expect(findCandidate(candidates, 'root')).toBeUndefined();
  });
  it('没有 bindingId 的旧轨迹：同名不同对象用 objId 区分，不会撞 key 被去重', () => {
    const objects = new Map<number, Obj>([
      [7, obj(7, 'matrix', 'int[2][2]')],
      [8, obj(8, 'matrix', 'int[2][2]')],
    ]);
    const step = stepWith(
      [
        { depth: 0, fn: 'main', file: 'main.cpp', line: 1, vars: [{ name: 'g', scope: 'local', val: { k: 'ref', id: 7 } }] },
        { depth: 1, fn: 'walk', file: 'main.cpp', line: 1, vars: [{ name: 'g', scope: 'local', val: { k: 'ref', id: 8 } }] },
      ],
      objects,
    );
    const candidates = bindingCandidates(step, objects);
    expect(candidates.map((item) => candidateKey(item))).toEqual(['g#obj:7', 'g#obj:8']);
    expect(findCandidate(candidates, 'g#obj:8')?.objId).toBe(8);
  });
  it('旧配置只存变量名：同名唯一时按名回退，同名多个不猜', () => {
    const candidates = [
      { name: 'root', bindingId: 'b1', objId: 1, objKind: 'node', type: 'Node' },
      { name: 'root', bindingId: 'b5', objId: 2, objKind: 'node', type: 'Node' },
      { name: 'G', bindingId: 'b2', objId: 3, objKind: 'matrix', type: 'int[4][4]' },
    ];
    // 有身份：精确匹配
    expect(initialCandidateKey(candidates, { variable: 'root', variableBindingId: 'b5' })).toBe('root#b5');
    // 无身份、同名唯一：按名字回退
    expect(initialCandidateKey(candidates, { variable: 'G' })).toBe('G#b2');
    // 无身份、同名多个：不猜，返回空串交给上层回落
    expect(initialCandidateKey(candidates, { variable: 'root' })).toBe('');
    // 没有配置：只有一个候选才预选
    expect(initialCandidateKey([candidates[2]], null)).toBe('G#b2');
    expect(initialCandidateKey(candidates, null)).toBe('');
  });
});
