import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/coin-change',
  title: '零钱兑换',
  category: 'dp',
  subtitle: '一维 dp 记录每个金额的最少硬币数，从小到大逐个金额拼出来。',
  difficulty: 2,
  tags: ['DP', '完全背包', 'LeetCode 322'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n 与目标金额 amount，第二行 n 个硬币面值',
    presets: [
      { name: '11 元（3 枚）', text: '3 11\n1 2 5' },
      { name: '3 元凑不出（-1）', text: '1 3\n2' },
      { name: '10 元（2 枚）', text: '3 10\n2 5 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3',
  complexity: {
    time: 'O(n · amount)',
    space: 'O(amount)',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[j] 表示凑出金额 j 所需的最少硬币枚数。dp 的下标是“金额”而不是“前几个硬币”，因为我们关心的是每个金额能否被凑出、最少要几枚，硬币种类在转移时枚举。',
    },
    {
      title: '转移方程',
      body: '对每个金额 j 和每种面值 coins[i]，若 j >= coins[i]，则 dp[j] = min(dp[j], dp[j-coins[i]] + 1)：先用面值 coins[i] 的硬币开个头，剩下的 j-coins[i] 用最优方案补齐。填表顺序：外层硬币、内层金额从小到大（正序保证同一种硬币可以用多次）；边界 dp[0] = 0、其余为 INF；答案在 dp[amount]。',
    },
    {
      title: '易错点',
      body: '初始化必须把 dp[1..amount] 置成 INF，只把 dp[0] 置 0，否则“凑不出”会被误算成 0 枚；内层金额要正序枚举，倒序就变成每种硬币只能用一次（0/1 背包）；INF + 1 不能溢出，也不要拿 INF 参与真实比较；最后仍为 INF 时要输出 -1 而不是 INF。',
    },
  ],
  oj: [],
  related: ['dp/knapsack-full', 'dp/knapsack-01', 'greedy/coin-counterexample'],
  chapter: 'dp',
  status: 'ready',
});
