/**
 * 贪心分类（8 条）的独立验证用例。
 */

import type { AlgoCase } from './algo-support';
import type { Rng } from './algo-rng';
import * as ref from './algo-ref';

/** 右端点互不相同的随机区间：保证活动选择/射箭的贪心选择唯一。 */
function distinctRightIntervals(rng: Rng, n: number): ref.Interval[] {
  const rights = rng.distinctInts(2, 20, n);
  return rights.map((r) => ({ l: rng.int(0, r - 1), r }));
}

function intervalsInput(intervals: readonly ref.Interval[]): string {
  return `${intervals.length}\n${intervals.map((iv) => `${iv.l} ${iv.r}`).join('\n')}`;
}

export const GREEDY_SPECS: Record<string, (rng: Rng) => AlgoCase[]> = {
  'greedy/activity-select': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 8);
      const intervals = distinctRightIntervals(rng, n);
      const chosen = ref.activitySelect(intervals);
      const expected = `${chosen.length}\n${chosen.join(' ')}`;
      const optimum = ref.intervalScheduleOpt(intervals);
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: intervalsInput(intervals),
        expected,
        check: () =>
          chosen.length === optimum
            ? null
            : `参考贪心 ${chosen.length} 与区间调度 DP 最优 ${optimum} 不一致`,
      });
    }
    return cases;
  },

  'greedy/candy': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const rating = Array.from({ length: n }, () => rng.int(1, 5));
      const counts = ref.candyCounts(rating);
      cases.push({
        label: `n=${n}, rating=[${rating.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${rating.join(' ')}`,
        expected: `${ref.sum(counts)}\n${counts.join(' ')}`,
      });
    }
    return cases;
  },

  'greedy/coin-counterexample': (rng) => {
    const cases: AlgoCase[] = [];

    const fixed = { coins: [1, 3, 4], amount: 6 };
    const fixedGreedy = ref.coinGreedyCount(fixed.coins, fixed.amount);
    const fixedOpt = ref.coinChangeMin(fixed.coins, fixed.amount);
    cases.push({
      label: '反例 1,3,4 凑 6',
      input: `3 ${fixed.amount}\n${fixed.coins.join(' ')}`,
      expected: `${fixedGreedy} ${fixedOpt}`,
      check: (actual) => {
        const [greedy, optimal] = ref.toInts(actual);
        if (greedy <= optimal) return `该用例应展示贪心劣于最优：greedy=${greedy}, dp=${optimal}`;
        return null;
      },
    });

    const fixed2 = { coins: [1, 5, 6, 9], amount: 11 };
    cases.push({
      label: '反例 1,5,6,9 凑 11',
      input: `4 ${fixed2.amount}\n${fixed2.coins.join(' ')}`,
      expected: `${ref.coinGreedyCount(fixed2.coins, fixed2.amount)} ${ref.coinChangeMin(fixed2.coins, fixed2.amount)}`,
      check: (actual) => {
        const [greedy, optimal] = ref.toInts(actual);
        if (greedy <= optimal) return `该用例应展示贪心劣于最优：greedy=${greedy}, dp=${optimal}`;
        return null;
      },
    });

    for (let round = 0; round < 2; round++) {
      const n = rng.int(2, 4);
      const rest = rng.distinctInts(2, 8, n - 1);
      const coins = rng.shuffle([1, ...rest]);
      const amount = rng.int(1, 12);
      cases.push({
        label: `coins=[${coins.join(',')}], amount=${amount}，随机 ${round + 1}`,
        input: `${n} ${amount}\n${coins.join(' ')}`,
        expected: `${ref.coinGreedyCount(coins, amount)} ${ref.coinChangeMin(coins, amount)}`,
      });
    }
    return cases;
  },

  'greedy/fractional-knapsack': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 6);
      const cap = rng.int(1, 20);
      const items: ref.Item[] = [];
      for (let i = 0; i < n; i++) items.push({ w: rng.int(1, 10), v: rng.int(1, 20) });
      const expectedValue = ref.fractionalKnapsack(items, cap);
      cases.push({
        label: `n=${n}, cap=${cap}，第 ${round + 1} 组`,
        input: `${n} ${cap}\n${items.map((it) => `${it.w} ${it.v}`).join('\n')}`,
        check: (actual) => {
          const matched = /^-?\d+\.\d{2}$/u.exec(actual.trim());
          if (!matched) return `输出不是两位小数：${actual}`;
          const value = Number(matched[0]);
          if (Math.abs(value - expectedValue) > 0.005 + 1e-9) {
            return `最大价值 ${value} 与参考 ${expectedValue.toFixed(6)} 的差超过 0.005（两位小数舍入容差）`;
          }
          return null;
        },
      });
    }
    return cases;
  },

  'greedy/gas-station': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 8);
      const gas = Array.from({ length: n }, () => rng.int(0, 10));
      const cost = Array.from({ length: n }, () => rng.int(0, 10));
      const reference = ref.gasStationValidStarts(gas, cost);
      cases.push({
        label: `n=${n}, gas=[${gas.join(',')}], cost=[${cost.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${gas.join(' ')}\n${cost.join(' ')}`,
        check: (actual) => {
          const value = Number(actual.trim());
          if (!Number.isInteger(value)) return `输出不是整数：${actual}`;
          if (reference.total < 0) {
            return value === -1 ? null : `总油量不足应输出 -1，实际 ${value}`;
          }
          if (!reference.starts.includes(value)) {
            return `起点 ${value} 不可行；可行起点为 [${reference.starts.join(',')}]`;
          }
          if (reference.total > 0 && reference.starts.length === 1 && value !== reference.starts[0]) {
            return `总油量有盈余时起点唯一应为 ${reference.starts[0]}，实际 ${value}`;
          }
          return null;
        },
      });
    }
    return cases;
  },

  'greedy/jump-game': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const jumps = Array.from({ length: n }, () => rng.int(0, 5));
      const reference = ref.jumpGameReach(jumps);
      cases.push({
        label: `n=${n}, a=[${jumps.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${jumps.join(' ')}`,
        check: (actual) => {
          const parts = actual.trim().split(/\s+/u).map(Number);
          if (parts.length !== 2 || parts.some((value) => !Number.isInteger(value))) {
            return `应输出两个整数，实际：${actual}`;
          }
          const [ok, farthest] = parts;
          const expectedOk = reference.reachable ? 1 : 0;
          if (ok !== expectedOk) return `可达性 ${ok}，参考 ${expectedOk}`;
          if (!reference.reachable) {
            if (farthest !== reference.farthest) {
              return `不可达时最远下标应为 ${reference.farthest}，实际 ${farthest}`;
            }
            return null;
          }
          if (farthest < n - 1) return `已可达但最远下标 ${farthest} < n-1`;
          if (farthest > reference.farthest) {
            return `最远下标 ${farthest} 超过可达范围内最大跳跃 ${reference.farthest}`;
          }
          return null;
        },
      });
    }
    return cases;
  },

  'greedy/merge-fruit': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const weights = Array.from({ length: n }, () => rng.int(1, 30));
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: `${n}\n${weights.join(' ')}`,
        expected: `${ref.mergeFruitTotal(weights)}`,
      });
    }
    return cases;
  },

  'greedy/min-arrows': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 8);
      const intervals = distinctRightIntervals(rng, n);
      const reference = ref.minArrows(intervals);
      cases.push({
        label: `n=${n}, 第 ${round + 1} 组`,
        input: intervalsInput(intervals),
        expected: `${reference.count}\n${reference.positions.join(' ')}`,
        check: () => {
          for (const interval of intervals) {
            const covered = reference.positions.some(
              (position) => position >= interval.l && position <= interval.r,
            );
            if (!covered) return `区间 [${interval.l}, ${interval.r}] 没有被任何箭覆盖`;
          }
          return null;
        },
      });
    }
    return cases;
  },
};
