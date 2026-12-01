import { describe, expect, it } from 'vitest';
import type { Obj, Step, Trace } from '@shared/trace';
import { computeStats, createTraceView, outputAt, validateTrace } from '@shared/trace';

function prim(v: string, t = 'int') {
  return { k: 'prim' as const, t, v };
}

function arr(id: number, ver: number, values: string[]): Obj {
  return { id, ver, kind: 'array', type: `int[${values.length}]`, elems: values.map((v) => prim(v)), alive: true };
}

function step(i: number, line: number, dirty: Obj[], removed: number[] = [], out?: string, kind?: Step['kind']): Step {
  return {
    i,
    file: 'main.c',
    line,
    kind: kind ?? 'line',
    frames: [{ depth: 0, fn: 'main', line, file: 'main.c', vars: [] }],
    dirty,
    removed,
    out,
    explain: kind === 'call' ? { kind: 'compare' } : undefined,
  };
}

describe('trace view', () => {
  const trace: Trace = {
    meta: { language: 'c', files: [{ id: 'main.c', path: 'main.c' }] },
    steps: [
      step(0, 3, [arr(1, 1, ['1', '2', '3'])]),
      step(1, 4, [arr(1, 2, ['1', '3', '2'])], [], undefined, 'call'),
      step(2, 5, [arr(2, 1, ['9'])], [], 'done\n'),
      step(3, 6, [], [1], undefined, 'end'),
    ],
  };

  it('merges deltas for random access', () => {
    const view = createTraceView(trace);
    expect(view.objectAt(0).size).toBe(1);
    expect(view.objectAt(1).get(1)?.ver).toBe(2);
    expect(view.objectAt(1).get(1)?.elems?.[1]).toMatchObject({ v: '3' });
    expect(view.objectAt(2).size).toBe(2);
    expect(view.objectAt(3).has(1)).toBe(false);
    expect(view.objectAt(3).has(2)).toBe(true);
    expect(view.objectAt(99).size).toBe(1);
  });

  it('collects output up to the current step', () => {
    expect(outputAt(trace.steps, 1)).toBe('');
    expect(outputAt(trace.steps, 2)).toBe('done\n');
  });

  it('validates a well-formed trace', () => {
    expect(validateTrace(trace)).toEqual([]);
  });

  it('flags broken traces', () => {
    const broken: Trace = {
      meta: { language: 'c', files: [{ id: 'main.c', path: 'main.c' }] },
      steps: [step(0, 0, [])],
    };
    expect(validateTrace(broken).length).toBeGreaterThan(0);
  });

  it('computes stats', () => {
    const stats = computeStats(trace.steps, 6);
    expect(stats.steps).toBe(4);
    expect(stats.maxDepth).toBe(1);
    expect(stats.compares).toBe(1);
  });
});
