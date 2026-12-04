import { describe, expect, it } from 'vitest';
import { PROBLEM_MAP } from '@content/problems';
import { runC } from '@engine/cinterp';
import { graphBindingFromTrace } from '@shared/binding';

describe('题库入口孤立点 GraphBinding', () => {
  it('eoj-1816 保留 4 个节点、3 条边，结点 3 无关联边', () => {
    const problem = PROBLEM_MAP.get('eoj-1816')!;
    const sample = problem.samples[0];
    const trace = runC({
      files: [{ id: 'main.cpp', path: 'main.cpp', source: problem.solution!.code }],
      entry: 'main.cpp',
      stdin: sample.input,
      language: 'cpp',
      limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 8000 },
    });
    expect(trace.output?.trim()).toBe('no');
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'problem',
      runId: 'problem-eoj-1816',
      variable: 'G',
      n: 4,
      directed: false,
      noEdge: 0,
    });
    expect(binding.snapshot.nodes).toHaveLength(4);
    expect(binding.snapshot.edges).toHaveLength(3);
    expect(binding.snapshot.edges.some((edge) => edge.source === '3' || edge.target === '3')).toBe(false);
  });
});
