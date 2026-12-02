import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/optimal-bst',
  title: '最优二叉搜索树（期望代价）',
  category: 'dp',
  subtitle: '区间 DP 枚举根结点，让高频关键字的查找深度更浅，求最小的加权查找代价。',
  difficulty: 3,
  tags: ['区间 DP', '二叉搜索树', '期望查找代价'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n（关键字个数），第二行 n 个整数表示各关键字的查找频率（权值）',
    presets: [
      { name: '10 20 30 40（180）', text: '4\n10 20 30 40' },
      { name: '三个等频关键字（5）', text: '3\n1 1 1' },
      { name: '30 10 20（100）', text: '3\n30 10 20' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '180',
  complexity: {
    time: 'O(n³)',
    space: 'O(n²)',
  },
  sections: [
    {
      title: '状态定义',
      body: '关键字按大小排好序，任何一棵 BST 的子树都对应一段连续的关键字区间，所以状态取区间：w[l][r] 是 f[l..r] 的权和，dp[l][r] 是用第 l..r 个关键字建树的最小加权查找代价。空区间没有关键字，代价为 0。',
    },
    {
      title: '转移方程',
      body: '枚举根 k：左子树装 [l, k-1]，右子树装 [k+1, r]，两棵子树内部再各自最优。这一段的每个关键字查找时都要先和根比较一次，因此整段权和 w[l][r] 都要加进来：dp[l][r] = w[l][r] + min{ dp[l][k-1] + dp[k+1][r] }，k 取 l..r。w 用前缀和 pre 求出：w[l][r] = pre[r+1] - pre[l]。区间长度从 1 填到 n，答案在 dp[0][n-1]，root[l][r] 记录选中的根。',
    },
    {
      title: '易错点',
      body: '权值和 w[l][r] 漏掉就变成“深度之和最小”，答案偏小；比较时要把 w 排除在外，否则后面会拿子树代价和“已经加上 w 的 dp”相比，很容易让最后一个根获胜（本例会错成 200，正确做法是用 best 单独记录子树代价）；k = l 时左子树为空、k = r 时右子树为空，空区间必须是 0 而不是越界访问；输出的是加权代价总和，除以总权值和才是期望查找次数（本例 180 / 100 = 1.8）。',
    },
  ],
  oj: [],
  related: ['dp/matrix-chain', 'dp/stone-merge', 'tree/bst-search'],
  chapter: 'dp',
  status: 'ready',
});
