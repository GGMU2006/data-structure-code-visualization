import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/stock-once',
  title: '买卖股票的最佳时机',
  category: 'dp',
  subtitle: '只允许买卖各一次，边扫边记历史最低价，每天算一次“今天卖”的收益。',
  difficulty: 1,
  tags: ['DP', '线性递推', 'LeetCode 121'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数表示每天的股价',
    presets: [
      { name: '6 天（5）', text: '6\n7 1 5 3 6 4' },
      { name: '一路下跌（0）', text: '5\n7 6 4 3 1' },
      { name: '先跌后涨（6）', text: '5\n2 4 1 7 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '5',
  complexity: {
    time: 'O(n)',
    space: 'O(n)（用滚动变量只需 O(1)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i] 表示只考虑前 i+1 天（第 0 天到第 i 天），只允许买入一次、卖出一次能获得的最大利润。买入必须在卖出之前，所以真正决定收益的是“在最低点买、在之后的高点卖”。',
    },
    {
      title: '转移方程',
      body: '维护 minPrice 为第 0 天到第 i 天的最低股价，则第 i 天卖出可获利 prices[i] - minPrice。dp[i] = max(dp[i-1], prices[i] - minPrice)：要么今天不操作沿用昨天，要么今天卖出。填表顺序 i 从左到右；边界 dp[0] = 0；答案在 dp[n-1]。',
    },
    {
      title: '易错点',
      body: '必须先用今天价格更新 minPrice，再用它计算收益，顺序写反会用到“未来”的最低价；dp 的初值取 0，允许不交易，全跌时输出 0 而不是负数；先买后卖的约束意味着不能把所有上坡收益相加（那是可以多次交易的版本）；n = 1 时答案为 0。',
    },
  ],
  oj: [],
  related: ['dp/max-subarray', 'dp/house-robber', 'greedy/jump-game'],
  chapter: 'dp',
  status: 'ready',
});
