import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '@content/catalog/registry';
import { PROBLEMS } from '@content/problems/index';
import { PROBLEM_THINKING } from '@content/problems/thinking';
import { PROBLEM_MAP } from '@content/problems/index';

describe('小白思路内容', () => {
  it('每条算法都有 explain.md 思路且结构完整', () => {
    const missing: string[] = [];
    const weak: string[] = [];
    for (const meta of ALGORITHMS) {
      const text = meta.beginner ?? '';
      if (text.trim().length === 0) {
        missing.push(meta.id);
        continue;
      }
      const sections = (text.match(/^## /gm) ?? []).length;
      if (text.length < 280 || sections < 4) weak.push(`${meta.id}（${text.length} 字 / ${sections} 节）`);
      expect(text).not.toMatch(/https?:\/\//);
    }
    expect(missing, `缺少小白思路：${missing.join(', ')}`).toEqual([]);
    expect(weak, `思路过短或小节不足：${weak.join(', ')}`).toEqual([]);
  });

  it('每道 OJ 题目都有小白解题思路', () => {
    expect(PROBLEMS.length).toBeGreaterThanOrEqual(50);
    const missing = PROBLEMS.filter((problem) => {
      const text = PROBLEM_THINKING[problem.id];
      return !text || text.trim().length < 100;
    }).map((problem) => problem.id);
    expect(missing, `缺少解题思路：${missing.join(', ')}`).toEqual([]);
    expect(Object.keys(PROBLEM_THINKING).sort()).toEqual(PROBLEMS.map((problem) => problem.id).sort());
  });

  it('DP 讲解必须覆盖最优子结构、重叠子问题与状态转移', () => {
    const weak = ALGORITHMS.filter((meta) => meta.category === 'dp').filter((meta) => {
      const text = meta.beginner ?? '';
      return !text.includes('最优子结构') || !text.includes('重叠子问题') || !/(状态与转移|状态转移|转移方程)/.test(text);
    }).map((meta) => meta.id);
    expect(weak, `DP 理论要素缺失：${weak.join(', ')}`).toEqual([]);
  });

  it('贪心讲解必须覆盖贪心选择性质、最优子结构与交换论证/反例', () => {
    const weak = ALGORITHMS.filter((meta) => meta.category === 'greedy').filter((meta) => {
      const text = meta.beginner ?? '';
      return (
        !text.includes('贪心选择性质') ||
        !text.includes('最优子结构') ||
        !/(交换论证|反例|失效)/.test(text)
      );
    }).map((meta) => meta.id);
    expect(weak, `贪心理论要素缺失：${weak.join(', ')}`).toEqual([]);
  });

  it('题库元数据完整（样例、外链、关联算法）', () => {
    for (const problem of PROBLEMS) {
      expect(problem.summary.length, `${problem.id} 摘要过短`).toBeGreaterThan(10);
      expect(problem.samples.length, `${problem.id} 缺少样例`).toBeGreaterThan(0);
      expect(problem.url).toMatch(/^https:\/\//);
      expect(PROBLEM_MAP.has(problem.id)).toBe(true);
      for (const algorithmId of problem.relatedAlgorithms) {
        expect(
          ALGORITHMS.some((meta) => meta.id === algorithmId),
          `${problem.id} 关联了不存在的算法 ${algorithmId}`,
        ).toBe(true);
      }
    }
  });
});
