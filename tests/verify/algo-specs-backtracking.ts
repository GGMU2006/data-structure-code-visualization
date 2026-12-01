/**
 * 回溯分类（4 条）的独立验证用例。
 *
 * 输出规模受 C 源码定长数组限制：子集结果表 ans[16][8]（n ≤ 4）；
 * N 皇后答案表 ans[8][8]（n=5 有 10 个解会越界，因此只验证 n=4 与 n=6）。
 */

import type { AlgoCase } from './algo-support';
import type { Rng } from './algo-rng';
import * as ref from './algo-ref';

export const BACKTRACKING_SPECS: Record<string, (rng: Rng) => AlgoCase[]> = {
  'backtracking/permutations': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      // n=5 有 120 个排列，逐次 printf 会超出默认 6000 步轨迹预算而被截断，
      // 因此按小规模 n ≤ 4 验证算法本身（n=5 的预算问题在报告中单独说明）。
      const n = rng.int(2, 4);
      const values = rng.distinctInts(-3, 9, n);
      const permutations = ref.permutationsSorted(values);
      cases.push({
        label: `n=${n}, values=[${values.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${values.join(' ')}`,
        expected: ref.formatRows(permutations),
      });
    }
    return cases;
  },

  'backtracking/subsets': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 4);
      const values = rng.distinctInts(-3, 9, n);
      const subsets = ref.subsetsInBinaryOrder(values);
      cases.push({
        label: `n=${n}, values=[${values.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${values.join(' ')}`,
        expected: subsets.map((subset) => `{${subset.join(' ')}}`).join('\n'),
      });
    }
    return cases;
  },

  'backtracking/combination-sum': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      let picked:
        | { n: number; target: number; candidates: number[]; combinations: number[][] }
        | undefined;
      // 结果表 ans[16][8]：把答案个数控制在 12 以内，避免越界干扰验证
      for (let attempt = 0; attempt < 40 && !picked; attempt++) {
        const n = rng.int(2, 4);
        const candidates = rng.distinctInts(1, 8, n);
        const target = rng.int(1, 8);
        const combinations = ref.combinationSumLex(candidates, target);
        if (combinations.length <= 12) picked = { n, target, candidates, combinations };
      }
      if (!picked) throw new Error('combination-sum 用例生成失败');
      cases.push({
        label: `n=${picked.n}, target=${picked.target}, 第 ${round + 1} 组`,
        input: `${picked.n} ${picked.target}\n${picked.candidates.join(' ')}`,
        expected: ref.formatRows(picked.combinations),
      });
    }
    return cases;
  },

  'backtracking/n-queens': (rng) => {
    const cases: AlgoCase[] = [];
    for (const n of [4, 6]) {
      const solutions = ref.nQueensSolutions(n);
      cases.push({
        label: n === 6 ? 'N=6（放宽轨迹预算以验证算法）' : 'N=4',
        input: `${n}`,
        expected: `${solutions.length}\n${ref.formatRows(solutions)}`.replace(/\n+$/u, ''),
        // N=6 的搜索树在默认 6000 步轨迹预算下会被截断，这里只放宽验证用的预算。
        limits: n === 6 ? { maxTraceSteps: 60000 } : undefined,
      });
    }
    void rng;
    return cases;
  },
};
