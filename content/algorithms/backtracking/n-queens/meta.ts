import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'backtracking/n-queens',
  title: 'N 皇后',
  category: 'backtracking',
  subtitle: '逐行放皇后，列与对角线冲突即剪枝，找到解就记表。',
  difficulty: 3,
  tags: ['回溯', '棋盘', '剪枝'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一个整数 N（N <= 6），输出解的个数与每种摆法',
    presets: [
      { name: 'N = 4', text: '4' },
      { name: 'N = 5（10 个解）', text: '5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '2\n2 4 1 3\n3 1 4 2',
  complexity: { time: 'O(N!)（剪枝后远小于全排列）', space: 'O(N²)' },
  sections: [
    {
      title: '棋盘与决策树',
      body: '把 N 行看成决策树的 N 层，每层选择皇后所在的列。棋盘矩阵 board[row][col] 为 1 表示该格放了皇后；pos[row] 记录第 row 行皇后所在的列（1 基）。递归到 row == N 说明 N 行都摆好了，把 pos 拷贝进答案表 ans 并让解计数加一。',
    },
    {
      title: '剪枝：同列与对角线',
      body: 'isSafe 只检查前面已经放好的行：若 pos[i] == col + 1 则同列冲突；若 |(pos[i]-1) - col| == row - i 则在同一对角线上。两类冲突任意一个成立就立刻返回 0，这一整棵子树都不用再搜——这就是可行性剪枝。最后把 board 与 pos 复原，回到上一行试下一列，体现“选择—递归—撤销”的完整闭环。',
    },
    {
      title: '易错点',
      body: '对角线判断要用列差的绝对值等于行差，不要漏掉负斜率方向；撤销时 pos[row] 也要清零；N = 4 只有 2 个解，N = 6 有 4 个解，可用来验证输出。棋盘面板会自动裁掉全零的行列，N 较小时也能看清。',
    },
  ],
  oj: ['lc-51'],
  related: ['backtracking/permutations', 'backtracking/subsets'],
  chapter: 'backtracking',
  status: 'ready',
});
