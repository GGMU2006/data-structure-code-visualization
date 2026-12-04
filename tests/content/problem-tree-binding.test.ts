import { describe, expect, it } from 'vitest';
import { PROBLEM_MAP } from '@content/problems';
import { runC } from '@engine/cinterp';
import { treeBindingFromTrace } from '@shared/binding';

describe('题库入口真实代码 -> TreeBinding', () => {
  it('lc-94 本题代码与动画输入生成 3 节点树', () => {
    const problem = PROBLEM_MAP.get('lc-94');
    expect(problem?.solution).toBeDefined();
    const sample = problem!.samples[0];
    const trace = runC({
      files: [{ id: 'main.cpp', path: 'main.cpp', source: problem!.solution!.code }],
      entry: 'main.cpp',
      stdin: sample.animationInput!,
      language: 'cpp',
      limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 8000 },
    });
    expect(trace.output?.trim()).toBe('1 3 2');    const binding = treeBindingFromTrace(trace, trace.steps.length - 1, {
      entry: 'problem',
      runId: 'problem-lc-94',
      variable: 'root',
    });
    expect(binding.snapshot.nodes).toHaveLength(3);
    expect(binding.snapshot.roots).toHaveLength(1);
    const root = binding.snapshot.nodes.find((node) => node.id === binding.snapshot.roots[0]);
    expect(root?.label).toBe('1');
    expect(root?.left).toBeUndefined();
    expect(root?.right).toBeDefined();
    const right = binding.snapshot.nodes.find((node) => node.id === root?.right);
    expect(right?.label).toBe('2');
    expect(right?.left).toBeDefined();
    expect(right?.right).toBeUndefined();
    expect(binding.source.entry).toBe('problem');
  });
});
