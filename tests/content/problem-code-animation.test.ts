import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '@content/problems/index';
import { runC } from '@engine/cinterp';

describe('题库代码动画', () => {
  it('ECNU 728 的代表性参考代码能用第一个样例生成轨迹', () => {
    for (const id of ['eoj728-1008', 'eoj728-1032', 'eoj728-1044']) {
      const problem = PROBLEMS.find((item) => item.id === id)!;
      const sample = problem.samples[0];
      const trace = runC({
        files: [{ id: 'main.cpp', path: 'main.cpp', source: problem.solution!.code }],
        entry: 'main.cpp',
        stdin: sample.input.startsWith('（') ? '' : sample.input,
        language: 'cpp',
        limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 6000 },
      });
      expect(trace.error, id).toBeUndefined();
      expect(trace.steps.length, id).toBeGreaterThan(3);
    }
  });
});
