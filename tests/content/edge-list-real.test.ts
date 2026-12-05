import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { graphBindingFromTrace } from '@shared/binding';

describe('真实平行边边表', () => {
  it('两条同端点边分别保留权重 7 和 9', () => {
    const source = `#include <iostream>
using namespace std;
struct Edge { int u; int v; int w; };
int main(){
    Edge g[2];
    g[0].u = 0; g[0].v = 1; g[0].w = 7;
    g[1].u = 0; g[1].v = 1; g[1].w = 9;
    cout << g[0].w << ' ' << g[1].w;
}`;
    const trace = runC({
      files: [{ id: 'main.cpp', path: 'main.cpp', source }],
      entry: 'main.cpp',
      language: 'cpp',
      limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 },
    });
    expect(trace.output?.trim()).toBe('7 9');
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'editor',
      runId: 'parallel-real',
      variable: 'g',
      representation: 'edgeList',
      n: 2,
      directed: true,
      uField: 'u',
      vField: 'v',
      wField: 'w',
    });
    expect(binding.snapshot.edges.map((edge) => edge.weight?.text)).toEqual(['7', '9']);
  });
});
