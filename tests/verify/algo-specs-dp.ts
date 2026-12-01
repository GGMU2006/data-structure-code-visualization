/**
 * 动态规划分类（12 条）的独立验证用例。
 * 全部为随机小规模输入，输出为单个整数（与 C 的 printf("%d\n") 对应）。
 */

import type { AlgoCase } from './algo-support';
import type { Rng } from './algo-rng';
import * as ref from './algo-ref';

function randomString(rng: Rng, length: number, alphabet: string): string {
  let text = '';
  for (let i = 0; i < length; i++) text += alphabet[rng.int(0, alphabet.length - 1)];
  return text;
}

function randomItems(rng: Rng, n: number): ref.Item[] {
  const items: ref.Item[] = [];
  for (let i = 0; i < n; i++) items.push({ w: rng.int(1, 8), v: rng.int(1, 20) });
  return items;
}

export const DP_SPECS: Record<string, (rng: Rng) => AlgoCase[]> = {
  'dp/climb-stairs': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 12);
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: `${n}`,
        expected: `${ref.climbStairs(n)}`,
      });
    }
    return cases;
  },

  'dp/house-robber': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const values = Array.from({ length: n }, () => rng.int(0, 20));
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: `${n}\n${values.join(' ')}`,
        expected: `${ref.houseRobber(values)}`,
      });
    }
    return cases;
  },

  'dp/max-subarray': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const values = Array.from({ length: n }, () => rng.int(-10, 10));
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: `${n}\n${values.join(' ')}`,
        expected: `${ref.maxSubarray(values)}`,
      });
    }
    return cases;
  },

  'dp/lis': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const values = Array.from({ length: n }, () => rng.int(-5, 10));
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: `${n}\n${values.join(' ')}`,
        expected: `${ref.lisLength(values)}`,
      });
    }
    return cases;
  },

  'dp/lcs': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const s1 = randomString(rng, rng.int(1, 8), 'abc');
      const s2 = randomString(rng, rng.int(1, 8), 'abc');
      cases.push({
        label: `"${s1}" vs "${s2}"，第 ${round + 1} 组`,
        input: `${s1} ${s2}`,
        expected: `${ref.lcsLength(s1, s2)}`,
      });
    }
    return cases;
  },

  'dp/knapsack-01': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 6);
      const cap = rng.int(0, 12);
      const items = randomItems(rng, n);
      cases.push({
        label: `n=${n}, cap=${cap}，第 ${round + 1} 组`,
        input: `${n} ${cap}\n${items.map((it) => `${it.w} ${it.v}`).join('\n')}`,
        expected: `${ref.knapsack01(items, cap)}`,
      });
    }
    return cases;
  },

  'dp/knapsack-full': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 6);
      const cap = rng.int(0, 12);
      const items = randomItems(rng, n);
      cases.push({
        label: `n=${n}, cap=${cap}，第 ${round + 1} 组`,
        input: `${n} ${cap}\n${items.map((it) => `${it.w} ${it.v}`).join('\n')}`,
        expected: `${ref.knapsackFull(items, cap)}`,
      });
    }
    return cases;
  },

  'dp/coin-change': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 4);
      const coins = rng.distinctInts(1, 10, n);
      const amount = rng.int(0, 20);
      cases.push({
        label: `coins=[${coins.join(',')}], amount=${amount}，第 ${round + 1} 组`,
        input: `${n} ${amount}\n${coins.join(' ')}`,
        expected: `${ref.coinChangeMin(coins, amount)}`,
      });
    }
    return cases;
  },

  'dp/edit-distance': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const s1 = randomString(rng, rng.int(1, 8), 'abc');
      const s2 = randomString(rng, rng.int(1, 8), 'abc');
      cases.push({
        label: `"${s1}" -> "${s2}"，第 ${round + 1} 组`,
        input: `${s1} ${s2}`,
        expected: `${ref.editDistance(s1, s2)}`,
      });
    }
    return cases;
  },

  'dp/unique-paths': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const m = rng.int(1, 8);
      const n = rng.int(1, 8);
      cases.push({
        label: `m=${m}, n=${n}，第 ${round + 1} 组`,
        input: `${m} ${n}`,
        expected: `${ref.uniquePaths(m, n)}`,
      });
    }
    return cases;
  },

  'dp/stock-once': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const prices = Array.from({ length: n }, () => rng.int(0, 20));
      cases.push({
        label: `n=${n}, prices=[${prices.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${prices.join(' ')}`,
        expected: `${ref.stockOnce(prices)}`,
      });
    }
    return cases;
  },

  'dp/stone-merge': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const weights = Array.from({ length: n }, () => rng.int(1, 20));
      cases.push({
        label: `n=${n}, weights=[${weights.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${weights.join(' ')}`,
        expected: `${ref.stoneMerge(weights)}`,
      });
    }
    return cases;
  },
};
