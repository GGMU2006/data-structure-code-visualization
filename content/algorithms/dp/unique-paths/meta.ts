import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/unique-paths',
  title: '不同路径',
  category: 'dp',
  subtitle: '只能向右或向下走，每个格子的路径数等于上方与左方之和。',
  difficulty: 2,
  tags: ['DP', '网格', 'LeetCode 62'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行两个整数 m 与 n（行数 列数，1..20；64 位安全教学范围）',
    presets: [
      { name: '3 行 6 列（21）', text: '3 6' },
      { name: '2 行 2 列（2）', text: '2 2' },
      { name: '4 行 5 列（35）', text: '4 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '21',
  complexity: {
    time: 'O(m · n)',
    space: 'O(m · n)（可滚动数组优化到 O(n)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i][j] 表示从左上角 (1,1) 走到第 i 行第 j 列的路径条数。由于每一步只能向右或向下，走到某个格子的“最后一步”只有两种来源，状态之间就有了递推关系。',
    },
    {
      title: '转移方程',
      body: 'dp[i][j] = dp[i-1][j] + dp[i][j-1]。边界：第一行只能一路向右，第一列只能一路向下，都只有 1 条路径，所以 dp[1][j] = dp[i][1] = 1。填表顺序 i 从上到下、j 从左到右，保证上方和左方先算好；答案在 dp[m][n]。',
    },
    {
      title: '易错点',
      body: '边界行与边界列必须单独赋 1，直接让转移式跑到 i=1 会访问 dp[0][j]（值为 0）导致答案错误；行列顺序别搞反，dp[m][n] 的 m 是行数；当 m 或 n 为 1 时答案就是 1；路径数增长很快，m、n 较大时要用 64 位整数或取模。',
    },
  ],
  oj: [],
  related: ['dp/climb-stairs', 'dp/stone-merge', 'graph/adj-matrix'],
  chapter: 'dp',
  status: 'ready',
});
