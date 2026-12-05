import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { graphBindingFromTrace } from '@shared/binding';

describe('真实源码的无权邻接表', () => {
  it('vector<vector<int>> [[2],[],[]] 运行后绑定为 0->2 并保留孤立点', () => {
    const source = `#include <iostream>
#include <vector>
using namespace std;
int main() {
    vector<vector<int>> g(3);
    g[0].push_back(2);
    cout << g[0][0] << ' ' << g[0].size() << ' ' << g[2].size();
    return 0;
}`;
    const trace = runC({
      files: [{ id: 'main.cpp', path: 'main.cpp', source }],
      entry: 'main.cpp',
      language: 'cpp',
      limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 },
    });
    expect(trace.output?.trim()).toBe('2 1 0');
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'editor',
      runId: 'adj-real',
      variable: 'g',
      representation: 'adjList',
      n: 3,
      directed: true,
    });
    expect(binding.snapshot.nodes.map((node) => node.id)).toEqual(['0', '1', '2']);
    expect(binding.snapshot.edges.map((edge) => `${edge.source}->${edge.target}`)).toEqual(['0->2']);
  });

  it('无效邻接点保留诊断，不在 Binding 静默过滤', () => {
    const source = `#include <iostream>
#include <vector>
using namespace std;
int main(){ vector<vector<int>> g(3); g[0].push_back(9); cout << g[0][0]; }`;
    const trace = runC({ files: [{ id: 'main.cpp', path: 'main.cpp', source }], entry: 'main.cpp', language: 'cpp', limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 } });
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'editor', runId: 'adj-invalid', variable: 'g', representation: 'adjList', n: 3, directed: true,
    });
    expect(binding.snapshot.edges).toHaveLength(0);
    expect(binding.snapshot.diagnostics.join(' ')).toContain('越界');
  });
});
