import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/preorder',
  title: '二叉树-前序遍历',
  category: 'tree',
  subtitle: '按“根-左-右”的顺序访问每个结点，用递归实现。',
  difficulty: 1,
  tags: ['二叉树', '递归', '先序'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行先序序列，-1 表示空子树（结点数不超过 8）',
    presets: [
      { name: '六结点样例', text: '1 2 4 -1 -1 5 -1 -1 3 7 -1 -1 -1' },
      { name: '四结点样例', text: '5 3 1 -1 -1 -1 9 -1 -1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'preorder: 1 2 4 5 3 7',
  complexity: {
    time: 'O(n)，每个结点恰好访问一次',
    space: 'O(h)，递归栈深度等于树高 h',
  },
  sections: [
    {
      title: '算法思想',
      body: '前序遍历规定“根-左-右”：进入一个结点先访问它自己，再整棵地遍历左子树，最后整棵地遍历右子树。三句递归调用就把整棵树的访问顺序固定下来了。',
    },
    {
      title: '递归过程',
      body: '对根结点调用 preorder 后，函数先输出根的值，然后以左孩子为参数调用自己；左子树全部返回后，再以右孩子为参数调用自己。空指针是递归的出口，直接 return。',
    },
    {
      title: '易错点',
      body: '递归出口必须写在访问之前，否则空指针会被解引用；三句的顺序不能调换，调换后就变成中序或后序；建树时 -1 的个数要和空子树一一对应，多写或少写都会让后面的读入错位。',
    },
  ],
  oj: [],
  related: ['tree/inorder', 'tree/postorder', 'tree/level-order'],
  chapter: 'tree',
  status: 'ready',
});
