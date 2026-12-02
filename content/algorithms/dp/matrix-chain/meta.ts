import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/matrix-chain',
  title: '矩阵链乘（区间 DP）',
  category: 'dp',
  subtitle: '按区间长度从小到大填表，枚举最后一处分隔，求矩阵连乘的最少标量乘法次数。',
  difficulty: 3,
  tags: ['区间 DP', '矩阵连乘', '最优括号方案'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n（矩阵个数），第二行 n+1 个整数 p0..pn；第 i 个矩阵的规模是 p[i-1] × p[i]',
    presets: [
      { name: '6 个矩阵（15125）', text: '6\n30 35 15 5 10 20 25' },
      { name: '4 个矩阵（405）', text: '4\n5 10 3 12 5' },
      { name: '2 个矩阵（192）', text: '2\n4 6 8' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '15125',
  complexity: {
    time: 'O(n³)',
    space: 'O(n²)',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[l][r] 表示把第 l 个到第 r 个矩阵按顺序乘成一个矩阵，所需的最少标量乘法次数。l == r 时只有一个矩阵，不用做乘法，代价为 0。状态的维度取“连续的一段链”，因为矩阵链只能相邻相乘，任何加括号方案切出来的一定是连续区间。',
    },
    {
      title: '转移方程',
      body: '最后一次乘法一定是把链分成 A[l..k] 与 A[k+1..r] 两段，各自先乘成一个矩阵，再把这两个矩阵相乘：左段结果是 p[l] × p[k+1]，右段结果是 p[k+1] × p[r+1]，所以最后一次乘法要 p[l] × p[k+1] × p[r+1] 次。于是 dp[l][r] = min{ dp[l][k] + dp[k+1][r] + p[l]·p[k+1]·p[r+1] }，k 取 l..r-1。填表必须先枚举长度 len = 2..n、再枚举左端点 l，答案在 dp[0][n-1]。',
    },
    {
      title: '易错点',
      body: '维度数组有 n+1 个数，第 i 个矩阵是 p[i-1] × p[i]，写成 p[l] × p[k] × p[r] 是典型的差一位错误；最后一次相乘的代价与 k 有关，不能提到 min 外面；dp[i][i] 必须是 0；按 l、r 双重循环直接填会用到还没算好的长区间，必须按区间长度递增；k 的右端取到 r-1，取到 r 会让右段变成空链。',
    },
  ],
  oj: [],
  related: ['dp/stone-merge', 'dp/lcs', 'dp/edit-distance'],
  chapter: 'dp',
  status: 'ready',
});
