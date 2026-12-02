import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/level-order',
  title: '二叉树-层序遍历',
  category: 'tree',
  subtitle: '借助队列逐层访问，同层严格从左到右。',
  difficulty: 2,
  tags: ['二叉树', '队列', 'BFS'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行先序序列，-1 表示空子树',
    presets: [
      { name: '六结点样例', text: '1 2 4 -1 -1 5 -1 -1 3 7 -1 -1 -1' },
      { name: '四结点样例', text: '5 3 1 -1 -1 -1 9 -1 -1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'level order: 1 2 3 4 5 7',
  complexity: {
    time: 'O(n)，每个结点入队、出队各一次',
    space: 'O(n)，队列最多同时存放一层结点',
  },
  sections: [
    {
      title: '算法思想',
      body: '层序遍历是二叉树的广度优先搜索：根结点先入队，然后反复“出队一个结点并访问，把它非空的左右孩子依次入队”。队列先进先出的性质保证了上层结点一定排在下层结点之前，同层则按入队顺序从左到右。',
    },
    {
      title: '为什么用队列',
      body: '用栈会变成深度优先；用队列才能保证“先发现的先处理”。把入队顺序换成“先右后左”，得到的层序就是每层从右到左，这也是常见的变形题。',
    },
    {
      title: '易错点',
      body: '入队前必须判空，空孩子不能进队列；循环条件是 front < rear 而不是 front <= rear；每出队一个结点才扩展它的孩子，顺序不能颠倒。',
    },
  ],
  oj: [],
  related: ['tree/preorder', 'tree/threaded'],
  chapter: 'tree',
  status: 'ready',
});
