import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/knapsack-full',
  title: '完全背包',
  category: 'dp',
  subtitle: '每种物品可以取任意多件，转移时从同一行继续取，而不是上一行。',
  difficulty: 2,
  tags: ['DP', '背包', '二维表'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n 与容量 cap（n≤10，cap≤200），接下来 n 行每行 w[i] v[i]',
    presets: [
      { name: '3 种物品 / 容量 10', text: '3 10\n2 3\n3 4\n4 5' },
      { name: '2 种物品 / 容量 10', text: '2 10\n3 4\n5 7' },
      { name: '只有 1 种物品', text: '1 7\n2 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '15',
  complexity: {
    time: 'O(n · cap)',
    space: 'O(n · cap)（一维写法可优化到 O(cap)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i][j] 表示只考虑前 i 种物品、背包容量为 j 时能获得的最大价值。与 0/1 背包完全一致，区别只体现在转移时引用哪一格。',
    },
    {
      title: '转移方程',
      body: 'dp[i][j] = max(dp[i-1][j], dp[i][j-w[i]] + v[i])（j >= w[i]）。第二个式子用的是同一行的 dp[i][j-w[i]]，含义是“拿走一件第 i 种物品后，还可以继续拿第 i 种”；而 0/1 背包用的是上一行的 dp[i-1][j-w[i]]，表示最多拿一件。填表顺序 i、j 都从小到大，答案在 dp[n][cap]。',
    },
    {
      title: '易错点',
      body: '把 dp[i][j-w[i]] 写成 dp[i-1][j-w[i]] 就退化成 0/1 背包；一维数组写法时完全背包要正序枚举容量（0/1 背包才是倒序），顺序写反结果会错；j 必须从 w[i] 开始才安全，写 dp[i][j-w[i]] 前要判断 j >= w[i]；完全背包的物品可以无限取，不需要“每件只能用一次”的额外维度。',
    },
  ],
  oj: [],
  related: ['dp/knapsack-01', 'dp/coin-change', 'greedy/fractional-knapsack'],
  chapter: 'dp',
  status: 'ready',
});
