import { describe, expect, it } from 'vitest';
import { PROBLEM_MAP } from '@content/problems';
import { runC } from '@engine/cinterp';
import { graphBindingFromTrace } from '@shared/binding';

describe('题库入口真实代码 -> GraphBinding', () => {
  it('eoj-1817 的本题代码与样例生成 3 点 3 边绑定', () => {
    const problem = PROBLEM_MAP.get('eoj-1817');
    expect(problem?.solution).toBeDefined();
    const sample = problem!.samples[0];
    const trace = runC({
      files: [{ id: 'main.cpp', path: 'main.cpp', source: problem!.solution!.code }],
      entry: 'main.cpp',
      stdin: sample.input,
      language: 'cpp',
      limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 8000 },
    });
    expect(trace.output?.trim()).toBe('25');
    const binding = graphBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'problem',
      runId: 'problem-eoj-1817',
      variable: 'G',
      n: 3,
      directed: false,
      noEdge: 0,
    });
    expect(binding.snapshot.nodes).toHaveLength(3);
    expect(binding.snapshot.edges).toHaveLength(3);
    expect(binding.source.entry).toBe('problem');
    expect(binding.source.stepId).toMatch(/^problem-eoj-1817:\d+$/);
  });
});
