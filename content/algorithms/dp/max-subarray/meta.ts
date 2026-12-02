import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/max-subarray',
  title: '最大子数组和',
  category: 'dp',
  subtitle: '以每个位置结尾考虑：前面的和是负资产就丢掉，只保留正贡献。',
  difficulty: 1,
  tags: ['DP', '线性递推', 'LeetCode 53'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（可含负数）',
    presets: [
      { name: '含负数（6 个）', text: '6\n-2 1 -3 4 -1 2' },
      { name: '全为正数', text: '5\n1 2 3 4 5' },
      { name: '全为负数', text: '5\n-3 -1 -2 -5 -4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '5',
  complexity: {
    time: 'O(n)',
    space: 'O(n)（可优化到 O(1)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i] 表示以 a[i] 结尾的所有连续子数组中的最大和。这个“必须包含 a[i]”的约束是解题关键：它让相邻两项之间产生直接联系，才写得出转移方程。',
    },
    {
      title: '转移方程',
      body: '对 a[i] 来说只有两种选择：接在前一段后面，得到 dp[i-1] + a[i]；或者从 a[i] 另起一段，得到 a[i]。因此 dp[i] = max(dp[i-1] + a[i], a[i])。填表顺序 i 从左到右；边界 dp[0] = a[0]；答案不是 dp[n-1]，而是所有 dp[i] 中的最大值。',
    },
    {
      title: '易错点',
      body: '直接把 dp[n-1] 当答案，遇到“最大子段在中间”的数据就错了，必须边填边更新 best；全为负数时不能把初值设成 0，否则正确答案会被 0 覆盖；转移里的第二项是 a[i] 而不是 0，否则无法表示“单独一个负数元素”也是一段。',
    },
  ],
  oj: [],
  related: ['dp/house-robber', 'dp/lis', 'advanced/sliding-window'],
  chapter: 'dp',
  status: 'ready',
});
