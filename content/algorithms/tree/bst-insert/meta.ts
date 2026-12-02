import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/bst-insert',
  title: '二叉排序树-插入',
  category: 'tree',
  subtitle: '小的往左、大的往右，落到空位置就是插入点。',
  difficulty: 2,
  tags: ['BST', '递归', '指针'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个互不相同的整数（依次插入）',
    presets: [
      { name: '经典六结点', text: '6\n45 24 53 12 37 93' },
      { name: '五结点', text: '5\n50 30 70 20 40' },
      { name: '递增序列（退化成链）', text: '4\n10 20 30 40' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'inorder: 12 24 37 45 53 93',
  complexity: {
    time: '单次插入 O(h)，n 次建树 O(n·h)；最坏（有序插入）为 O(n²)',
    space: 'O(h)，递归栈深度为树高',
  },
  sections: [
    {
      title: '算法思想',
      body: '二叉排序树满足“左子树全部小于根、右子树全部大于根”。插入时从根开始比较：比当前结点小就往左走，大就往右走，直到走到空指针，那里就是新结点应该挂的位置。',
    },
    {
      title: '为什么中序有序',
      body: '插入规则保证任何时刻中序序列都递增。所以插入完成后做一次中序遍历，输出必然是排序结果——这也是检验插入是否正确的简便方法。',
    },
    {
      title: '易错点',
      body: '递归插入必须把返回值接回父结点的指针（p->lchild = insert(...)），否则新结点会“挂丢”；相等关键字要按题意处理，本实现直接忽略，若允许重复可约定放左边或右边。',
    },
  ],
  oj: [],
  related: ['tree/bst-search', 'tree/bst-delete', 'tree/avl-rotate'],
  chapter: 'bst-avl',
  status: 'ready',
});
