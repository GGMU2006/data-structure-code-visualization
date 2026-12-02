import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '@content/problems/index';
import { getAlgorithm } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';

const CASES = ['lc-70', 'lc-1143', 'lg-p1048', 'lg-p1616'];

describe('OJ 样例的动画输入适配', () => {
  for (const id of CASES) {
    it(`${id} 的 animationInput 能跑出对应答案`, () => {
      const problem = PROBLEMS.find((item) => item.id === id)!;
      const sample = problem.samples.find((item) => item.animationInput);
      expect(sample, `${id} 没有动画输入`).toBeTruthy();
      const meta = getAlgorithm(problem.relatedAlgorithms[0])!;
      const trace = runC({
        files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
        entry: meta.entry,
        stdin: sample!.animationInput!,
        language: 'cpp',
      });
      expect(trace.error).toBeUndefined();
      expect(trace.output?.trim()).toBe(sample!.animationOutput);
    });
  }
});
