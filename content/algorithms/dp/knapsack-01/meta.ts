import source from './main.cpp?raw';
import vectorSource from './main-vector.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/knapsack-01',
  title: '0/1 背包',
  category: 'dp',
  subtitle: '每件物品只能取一次，在容量限制下让总价值最大。',
  difficulty: 2,
  tags: ['DP', '背包', '二维表'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  variants: [
    { id: 'vector', label: 'vector 写法', entry: 'main-vector.cpp', files: { 'main-vector.cpp': vectorSource }, expectedOutput: '16' },
  ],
  input: {
    label: '输入格式：第一行 n 与容量 cap（n≤10，cap≤200），接下来 n 行每行 w[i] v[i]',
    presets: [
      { name: '课堂样例（4 件 / 容量 9）', text: '4 9\n2 4\n3 5\n4 7\n1 1' },
      { name: '3 件 / 容量 5', text: '3 5\n1 2\n2 3\n3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '16',
  complexity: {
    time: 'O(n · cap)',
    space: 'O(n · cap)（可优化为一维数组 O(cap)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i][j] 表示只看前 i 件物品、容量为 j 时能获得的最大价值。第 0 行与第 0 列天然为 0，表示没有物品或没有容量。',
    },
    {
      title: '转移方程',
      body: 'dp[i][j] = max(dp[i-1][j], dp[i-1][j-w[i]] + v[i])，第二个式子仅在 j >= w[i] 时成立。填表顺序：i 从小到大，j 从小到大（或从大到小对一维数组做逆序）。',
    },
    {
      title: '易错点',
      body: '“每件物品只能取一次”决定了一维写法必须倒序枚举容量；dp 的维度是 n+1 与 cap+1；答案在 dp[n][cap]，而不是 dp[n][cap] 之外的位置。',
    },
  ],
  oj: [],
  related: ['dp/knapsack-full', 'dp/coin-change'],
  chapter: 'dp',
  status: 'ready',
});
