import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'backtracking/permutations',
  title: '全排列',
  category: 'backtracking',
  subtitle: '按层做选择，used 标记剪枝，回溯时撤销选择。',
  difficulty: 2,
  tags: ['回溯', '决策树', '剪枝'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个互不相同的整数',
    presets: [
      { name: 'n = 3', text: '3\n1 2 3' },
      { name: 'n = 4', text: '4\n1 2 3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '1 2 3\n1 3 2\n2 1 3\n2 3 1\n3 1 2\n3 2 1',
  complexity: { time: 'O(n · n!)', space: 'O(n)' },
  sections: [
    {
      title: '决策树',
      body: '把排列看成逐层填格：第 0 层填第一个数，第 1 层填第二个数……每层都从 n 个候选里挑一个还没用过的。决策表 board[depth][i] = 1 表示“第 depth 层选了候选 a[i]”，所以当前递归路径在矩阵里表现为每行至多一个 1；走到第 n 层就是一个完整排列，直接输出。',
    },
    {
      title: '选择、撤销与剪枝',
      body: '选择：used[i] = 1、board[depth][i] = 1、path[depth] = a[i]，然后递归下一层。撤销：递归返回后把 board 与 used 清零，相当于从决策树的一个分支退回父结点。剪枝：used[i] == 1 的候选直接跳过，避免同一个数在一层排列里出现两次。输入先升序排序，因此输出恰好是字典序。',
    },
    {
      title: '易错点',
      body: '撤销必须放在递归调用之后，且要恢复所有被改动的状态（used、board、path）；把 used 换成“从数组中删除元素、返回时插回”也能做，但恢复顺序更容易写错。n = 4 时共 4! = 24 个叶子，递归深度不超过 4。',
    },
  ],
  oj: ['lc-46'],
  related: ['backtracking/combination-sum', 'backtracking/subsets'],
  chapter: 'backtracking',
  status: 'ready',
});
