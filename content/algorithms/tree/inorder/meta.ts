import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/inorder',
  title: '二叉树-中序遍历',
  category: 'tree',
  subtitle: '按“左-根-右”访问，二叉排序树的中序序列必然有序。',
  difficulty: 1,
  tags: ['二叉树', '递归', '中序'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行先序序列，-1 表示空子树',
    presets: [
      { name: '六结点样例', text: '1 2 4 -1 -1 5 -1 -1 3 7 -1 -1 -1' },
      { name: '四结点样例', text: '5 3 1 -1 -1 -1 9 -1 -1' },
      { name: '3-node empty-left sample', text: '1 -1 2 3 -1 -1 -1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'inorder: 4 2 5 1 7 3',
  complexity: {
    time: 'O(n)，每个结点恰好访问一次',
    space: 'O(h)，递归栈深度等于树高 h',
  },
  sections: [
    {
      title: '算法思想',
      body: '中序遍历规定“左-根-右”：先把左子树整棵访问完，再访问根结点，最后访问右子树。因为根结点被夹在左右子树中间，所以它输出的位置正好把序列分成“比它小”和“比它大”两段。',
    },
    {
      title: '与二叉排序树的联系',
      body: '对二叉排序树做中序遍历，得到的序列一定是从小到大有序的。这条性质反过来也成立，因此“中序有序”常用来检验一棵树是不是二叉排序树。',
    },
    {
      title: '易错点',
      body: '访问根结点的那句必须写在两次递归之间，写在最前面会退化成前序；写到最后面则退化成后序；递归出口同样要在最前面。',
    },
  ],
  oj: [],
  related: ['tree/preorder', 'tree/postorder', 'tree/bst-insert'],
  chapter: 'tree',
  binding: { kind: 'tree', variable: 'root', leftField: 'lchild', rightField: 'rchild' },
  status: 'ready',
});
