import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'backtracking/subsets',
  title: '子集枚举',
  category: 'backtracking',
  subtitle: '每个元素选择或不选，二叉决策树走完就是全部子集。',
  difficulty: 2,
  tags: ['回溯', '子集', '二叉决策树'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: 'n = 3', text: '3\n1 2 3' },
      { name: 'n = 4', text: '4\n1 2 3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '{}\n{3}\n{2}\n{2 3}\n{1}\n{1 3}\n{1 2}\n{1 2 3}',
  complexity: { time: 'O(n · 2^n)', space: 'O(n)' },
  sections: [
    {
      title: '二叉决策树',
      body: '对第 idx 个元素只有两种选择：不选（直接递归 idx+1）或选（把 a[idx] 放进 cur、len 加一，再递归 idx+1）。因此整棵树是一棵满二叉树，共有 2^n 个叶子；每个叶子对应一个子集，把它拷进答案表 ans。先走“不选”分支，所以输出顺序是 {}、{3}、{2}、{2 3}……',
    },
    {
      title: '撤销与状态',
      body: '“选”的分支返回后必须撤销：cur[len-1] 清零、len 减一，否则后面的分支会看到上一分支残留的元素。当前子集面板用 count=len 只显示有效前缀，矩阵 ans 则累积所有已完成的结果，两者对照能看清“路径”和“结果”的区别。本题没有显式剪枝，因为每个子集都合法；若要按和剪枝，需要在“选”之前判断。',
    },
    {
      title: '易错点',
      body: '空集也要输出（用 {} 表示），不要漏掉第一个叶子；len 是全局变量而不是局部变量，撤销时减一即可，不要重新分配数组；n = 4 时共 16 个子集，答案表按 16 行准备。',
    },
  ],
  oj: ['lc-78'],
  related: ['backtracking/permutations', 'backtracking/combination-sum'],
  chapter: 'backtracking',
  status: 'ready',
});
