import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/house-robber',
  title: '打家劫舍',
  category: 'dp',
  subtitle: '相邻两间不能同时偷，每一间房都做“偷”与“不偷”的取舍。',
  difficulty: 1,
  tags: ['DP', '线性递推', 'LeetCode 198'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个非负整数表示每间房的金额',
    presets: [
      { name: '5 间房（12）', text: '5\n2 7 9 3 1' },
      { name: '4 间房（4）', text: '4\n1 2 3 1' },
      { name: '4 间房全相同', text: '4\n5 5 5 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '12',
  complexity: {
    time: 'O(n)',
    space: 'O(n)（可优化到 O(1)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i] 表示只考虑前 i 间房（a[0] 到 a[i-1]）时能偷到的最高金额。这里刻意让 dp 的下标比房屋下标多 1，dp[0] 表示“一间都没有”，便于统一处理边界。',
    },
    {
      title: '转移方程',
      body: '对第 i 间房（对应 a[i-1]）只有两种决策：不偷它，答案就是 dp[i-1]；偷它，则第 i-1 间不能偷，答案变成 dp[i-2] + a[i-1]。所以 dp[i] = max(dp[i-1], dp[i-2] + a[i-1])。边界 dp[0] = 0、dp[1] = a[0]，填表顺序 i 从 2 到 n，答案在 dp[n]。',
    },
    {
      title: '易错点',
      body: '房屋下标与 dp 下标差 1，写成 a[i] 会越界或错位；dp[i-2] 在 i = 2 时是 dp[0]，所以 dp[0] 必须存在并初始化为 0；转移里不要漏掉“不偷”这一支，否则遇到负数或小金额会算错；最后答案是 dp[n] 而不是 dp[n-1]。',
    },
  ],
  oj: [],
  related: ['dp/climb-stairs', 'dp/max-subarray', 'dp/coin-change'],
  chapter: 'dp',
  status: 'ready',
});
