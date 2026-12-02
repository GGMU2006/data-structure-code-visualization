import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/stone-merge',
  title: '石子合并（区间 DP）',
  category: 'dp',
  subtitle: '按区间长度从小到大填表，枚举最后一次合并的分界点，取最小总代价。',
  difficulty: 3,
  tags: ['区间 DP', '合并代价', '前缀和'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数表示每堆石子数',
    presets: [
      { name: '1 2 3 4（19）', text: '4\n1 2 3 4' },
      { name: '1 2 3（9）', text: '3\n1 2 3' },
      { name: '4 1 3 2（20）', text: '4\n4 1 3 2' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '19',
  complexity: {
    time: 'O(n³)',
    space: 'O(n²)',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i][j] 表示把第 i 堆到第 j 堆这一段石子合并成一堆的最小总代价。当 i == j 时只有一堆，不需要合并，代价为 0。区间 DP 的状态天生是“一段连续区间”，因为每次只能合并相邻的两堆。',
    },
    {
      title: '转移方程',
      body: '最后一次合并一定是把 [i, j] 分成 [i, k] 和 [k+1, j] 两段分别合成后，再把这两堆合起来。合并这两堆的代价就是该区间的石子总数 sum[j] - sum[i-1]。因此 dp[i][j] = min{ dp[i][k] + dp[k+1][j] } + sum[j] - sum[i-1]，k 取 i..j-1。填表顺序必须先枚举区间长度 len = 2..n，再枚举左端点，这样所有更短的子区间都已算好；答案在 dp[1][n]。',
    },
    {
      title: '易错点',
      body: '填表顺序不能按 i、j 双重循环直接从小到大，那样 dp[k+1][j]（长度更短但左端点更大）可能还没算；合并代价里的 sum[j] - sum[i-1] 每一项都不能漏，它代表“最后一次合并搬动的石子总数”；dp[i][i] 必须是 0；若题目是环形石子（首尾相邻），需要把数组复制一倍后做长度为 n 的区间 DP，再取所有起点中的最优值。',
    },
  ],
  oj: [],
  related: ['dp/lcs', 'dp/unique-paths', 'greedy/merge-fruit'],
  chapter: 'dp',
  status: 'ready',
});
