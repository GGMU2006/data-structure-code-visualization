/**
 * 独立于实现的算法正确性验证。
 *
 * 思路：不用作者写的 expectedOutput，而是用独立 JS 参考实现 + 确定性随机输入
 * 交叉验证 C 算法的 stdout。这样“同一个错误写两处”（源码与 expectedOutput 一起错）
 * 就无法蒙混过关。
 *
 * 范围：graph / dp / greedy / backtracking / advanced 共 39 条（graph 12、dp 12、
 * greedy 8、backtracking 4、advanced 3）。
 *
 * 输入规模严格受 C 源码定长数组约束（详见各 spec 文件注释）。
 *
 * 已知内容侧容量/轨迹预算问题（不是算法逻辑错误，本套件不覆盖，报告里单独列出）：
 * - backtracking/n-queens N=5：10 个解 > ans[8][8] 容量 → 引擎报数组越界（N=4/N=6 正常）；
 * - backtracking/n-queens N=6：默认 6000 步轨迹预算下 stdout 为空（meta 却提供了该预设）；
 * - backtracking/permutations n=5：默认预算下 120 个排列只输出 96 行；
 * - backtracking/subsets n=5：2^5=32 个子集 > ans[16][8] 容量 → 越界；
 * - backtracking/combination-sum 答案数 >16：ans[16][8] 越界。
 */

import { describe, expect, it } from 'vitest';
import { algorithmsOf } from '@content/catalog/registry';
import type { AlgorithmMeta, CategoryId } from '@content/catalog/types';
import { mulberry32, seedFor } from './algo-rng';
import { SPECS } from './algo-specs';
import type { AlgoCase } from './algo-support';
import { normalizeOutput, runAlgorithm } from './algo-support';

interface PreparedAlgorithm {
  meta: AlgorithmMeta;
  cases: AlgoCase[];
}

const SCOPED: Array<{ category: CategoryId; label: string }> = [
  { category: 'graph', label: '图' },
  { category: 'dp', label: '动态规划' },
  { category: 'greedy', label: '贪心' },
  { category: 'backtracking', label: '回溯' },
  { category: 'advanced', label: '进阶' },
];

const covered: string[] = [];
const skipped: Array<{ id: string; title: string; reason: string }> = [];

/**
 * 收集阶段就按固定种子生成全部用例：种子由算法 id 决定，
 * 因此失败可精确复现；同时汇总用例总数用于覆盖率报告。
 */
const prepared: Array<{ label: string; items: PreparedAlgorithm[] }> = SCOPED.map((scope) => {
  const items: PreparedAlgorithm[] = [];
  for (const meta of algorithmsOf(scope.category)) {
    const generate = SPECS[meta.id];
    if (!generate) {
      skipped.push({ id: meta.id, title: meta.title, reason: '没有独立参考实现' });
      continue;
    }
    const rng = mulberry32(seedFor(`verify-algo:${meta.id}`));
    items.push({ meta, cases: generate(rng) });
    covered.push(meta.id);
  }
  return { label: scope.label, items };
});

const totalAlgorithms = SCOPED.reduce(
  (sum, scope) => sum + algorithmsOf(scope.category).length,
  0,
);
const totalCases = prepared.reduce(
  (sum, scope) => sum + scope.items.reduce((sub, item) => sub + item.cases.length, 0),
  0,
);

for (const scope of prepared) {
  describe(`算法正确性验证 · ${scope.label}`, () => {
    if (scope.items.length === 0) {
      it('该分类没有需要验证的算法', () => {
        expect(true).toBe(true);
      });
      return;
    }

    for (const { meta, cases } of scope.items) {
      it(meta.title, () => {
        expect(cases.length, `${meta.id} 的用例数应为 2–5 组`).toBeGreaterThanOrEqual(2);
        expect(cases.length, `${meta.id} 的用例数应为 2–5 组`).toBeLessThanOrEqual(5);

        for (const [index, testCase] of cases.entries()) {
          const label = testCase.label ?? `第 ${index + 1} 组`;
          const context = `算法 ${meta.id}（${meta.title}）· ${label}\n输入:\n${testCase.input || '（空）'}`;

          let actual: string;
          try {
            actual = normalizeOutput(runAlgorithm(meta, testCase.input, testCase.limits));
          } catch (error) {
            throw new Error(`${context}\n执行失败：${(error as Error).message}`);
          }

          if (testCase.expected !== undefined) {
            const expected = normalizeOutput(testCase.expected);
            if (actual !== expected) {
              throw new Error(
                `${context}\n期望:\n${expected || '（空）'}\n实际:\n${actual || '（空）'}`,
              );
            }
          }

          if (testCase.check) {
            const problem = testCase.check(actual);
            if (problem) {
              throw new Error(`${context}\n校验失败：${problem}\n实际:\n${actual || '（空）'}`);
            }
          }
        }
      });
    }
  });
}

describe('验证覆盖统计', () => {
  it('覆盖率不低于 85%', () => {
    const ratio = totalAlgorithms === 0 ? 1 : covered.length / totalAlgorithms;
    // eslint-disable-next-line no-console
    console.log(
      [
        `[verify-algo] 覆盖 ${covered.length}/${totalAlgorithms} 条（${(ratio * 100).toFixed(1)}%），` +
          `用例 ${totalCases} 组，跳过 ${skipped.length} 条`,
        ...skipped.map((item) => `[verify-algo] 跳过 ${item.id}（${item.title}）：${item.reason}`),
      ].join('\n'),
    );
    expect(ratio).toBeGreaterThanOrEqual(0.85);
  });

  it('没有未覆盖的范围内算法被静默忽略', () => {
    expect(covered.length + skipped.length).toBe(totalAlgorithms);
  });
});
