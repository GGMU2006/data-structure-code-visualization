import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/climb-stairs',
  title: '爬楼梯',
  category: 'dp',
  subtitle: '每次跨 1 阶或 2 阶，走到第 n 阶的方案数就是前两阶方案数之和。',
  difficulty: 1,
  tags: ['DP', '线性递推', 'LeetCode 70'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行一个整数 n（台阶数，0..45；int 安全教学范围）',
    presets: [
      { name: '6 阶', text: '6' },
      { name: '5 阶', text: '5' },
      { name: '4 阶', text: '4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13',
  complexity: {
    time: 'O(n)',
    space: 'O(n)（可滚动变量优化到 O(1)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i] 表示从地面爬到第 i 阶台阶的走法总数。定义里必须写清“第 i 阶”是终点，这样才方便用“最后一步”来拆分问题。',
    },
    {
      title: '转移方程',
      body: '最后一步只有两种可能：从第 i-1 阶跨 1 阶上来，或从第 i-2 阶跨 2 阶上来，两条路线互不重叠，所以 dp[i] = dp[i-1] + dp[i-2]。填表顺序 i 从 2 到 n，从左到右；边界 dp[0] = 1、dp[1] = 1；答案位置是 dp[n]。',
    },
    {
      title: '易错点',
      body: 'dp[0] 取 1 而不是 0，否则 dp[2] = dp[1] + dp[0] 会少算“一次跨 2 阶”这一种走法；dp[1] 也只有 1 种；递推的起点从 i = 2 开始，写成 i = 3 会漏掉两种走法。空间上其实只需要保留前两项，滚动更新即可 O(1)。',
    },
  ],
  oj: [],
  related: ['dp/house-robber', 'dp/unique-paths', 'dp/stone-merge'],
  chapter: 'dp',
  status: 'ready',
});
