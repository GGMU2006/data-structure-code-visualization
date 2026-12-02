import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/lis',
  title: '最长递增子序列',
  category: 'dp',
  subtitle: '以每个元素结尾回顾前面所有元素，把比自己小的最优长度接上来。',
  difficulty: 2,
  tags: ['DP', '子序列', 'LeetCode 300'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '混合序列（6 个）', text: '6\n1 7 3 5 9 4' },
      { name: '完全递减', text: '5\n5 4 3 2 1' },
      { name: '交错序列', text: '6\n10 9 2 5 3 7' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4',
  complexity: {
    time: 'O(n²)（可用贪心 + 二分做到 O(n log n)）',
    space: 'O(n)',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i] 表示以 a[i] 结尾的最长递增子序列长度。注意子序列不要求连续，所以不能像最大子数组那样只看前一格，必须回头看所有更靠前的位置。',
    },
    {
      title: '转移方程',
      body: '对每个 j < i，若 a[j] < a[i]，就可以把 a[i] 接在以 a[j] 结尾的序列后面，得到长度 dp[j] + 1；在所有合法 j 中取最大，并至少保留 1（自己单独成列）。即 dp[i] = max(1, max{dp[j] + 1 | j < i, a[j] < a[i]})。填表顺序 i 从小到大；边界 dp[0] = 1；答案是 max(dp[0..n-1])。',
    },
    {
      title: '易错点',
      body: '答案是全局最大值而不是 dp[n-1]，因为最长递增子序列可能在中间结束；条件必须同时满足 a[j] < a[i] 与 dp[j] + 1 > dp[i]，少了前者会接上更大的元素；dp[i] 的初值要设为 1，否则递减序列会算出 0；本做法是 O(n²)，n 很大时需要换贪心 + 二分。',
    },
  ],
  oj: [],
  related: ['dp/max-subarray', 'dp/lcs', 'advanced/binary-answer'],
  chapter: 'dp',
  status: 'ready',
});
