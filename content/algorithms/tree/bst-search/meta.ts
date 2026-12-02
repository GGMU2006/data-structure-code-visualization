import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/bst-search',
  title: '二叉排序树-查找',
  category: 'tree',
  subtitle: '从根开始一路比较，每步只走一条分支。',
  difficulty: 2,
  tags: ['BST', '查找', '路径'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行待查找的关键字 key',
    presets: [
      { name: '查找 37（命中）', text: '6\n45 24 53 12 37 93\n37' },
      { name: '查找 50（失败）', text: '6\n45 24 53 12 37 93\n50' },
      { name: '查找最小值 12', text: '6\n45 24 53 12 37 93\n12' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'path: 45 24 37\nfound 37',
  complexity: {
    time: 'O(h)，h 为树高；最好 O(log n)，最坏 O(n)',
    space: 'O(1)，迭代写法不需要递归栈',
  },
  sections: [
    {
      title: '算法思想',
      body: '借助有序性剪枝：把 key 和当前结点比较，相等则命中；key 更小说明目标只可能在左子树，更大则只可能在右子树。每比较一次就砍掉一整棵子树，这正是“二分”思想在树上的体现。',
    },
    {
      title: '查找长度',
      body: '比较次数等于查找路径上的结点数，也就是目标结点所在层数。所有结点查找长度的平均值就是 ASL，它取决于树的形状：树越接近平衡，ASL 越小。',
    },
    {
      title: '易错点',
      body: '循环条件应是 p != NULL，走到空指针才算失败；每次只更新一个方向，不能同时往两边走；建树顺序不同会得到不同形状的 BST，ASL 也随之不同。',
    },
  ],
  oj: [],
  related: ['tree/bst-insert', 'tree/bst-delete', 'tree/avl-rotate'],
  chapter: 'bst-avl',
  status: 'ready',
});
