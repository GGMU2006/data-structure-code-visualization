import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/coin-counterexample',
  title: '纸币找零（贪心反例）',
  category: 'greedy',
  subtitle: '面值从大到小贪心不一定最优，用 DP 最优值当场对照。',
  difficulty: 2,
  tags: ['贪心', '反例', '零钱兑换'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n 与金额 amount，第二行 n 种纸币面值',
    presets: [
      { name: '反例：面值 1 3 4 凑 6', text: '3 6\n1 3 4' },
      { name: '反例：面值 1 5 6 9 凑 11', text: '4 11\n1 5 6 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3 2',
  complexity: { time: 'O(n log n + n · amount)', space: 'O(amount)' },
  sections: [
    {
      title: '贪心策略',
      body: '排序键是纸币面值，按从大到小排序；选择顺序是“能换几张最大面值就换几张”，余数继续交给更小的面值。对 1、3、4 凑 6 元，贪心先拿 4 元，剩 2 元只能用两张 1 元，共 3 张。面板上的 dp 数组则用动态规划算出真正的最优张数：dp[j] = min(dp[j - coin[i]] + 1)。',
    },
    {
      title: '反例分析',
      body: '最优方案是 3 + 3 两张，贪心却要 3 张，所以贪心在这里失效。原因是 4 元面值虽然最大，但拿掉它以后剩余金额无法被更高面值组合高效填满；贪心只看“当前这一步最大”，看不到余数结构。只有当货币面值系统满足“规范（canonical）”性质时，例如常见的 1、5、10、20、50、100，贪心才恰好最优。',
    },
    {
      title: '易错点',
      body: '不能因为贪心在本例失败就认为所有找零都要 DP；题目若保证面值规范，贪心仍然可用。写 DP 时 dp[0] = 0，其余初始化为一个大数，转移要判断 coin[i] <= j，避免下标越界。',
    },
  ],
  oj: ['lc-322'],
  related: ['dp/coin-change', 'greedy/fractional-knapsack'],
  chapter: 'greedy',
  status: 'ready',
});
