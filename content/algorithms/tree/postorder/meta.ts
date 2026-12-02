import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/postorder',
  title: '二叉树-后序遍历',
  category: 'tree',
  subtitle: '按“左-右-根”访问，根结点总是最后被处理。',
  difficulty: 1,
  tags: ['二叉树', '递归', '后序'],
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
  expectedOutput: 'postorder: 4 5 2 7 3 1',
  complexity: {
    time: 'O(n)，每个结点恰好访问一次',
    space: 'O(h)，递归栈深度等于树高 h',
  },
  sections: [
    {
      title: '算法思想',
      body: '后序遍历规定“左-右-根”：两次递归分别处理左右子树，等两棵子树都处理完，才访问根结点。因此后序序列的最后一个元素一定是整棵树的根。',
    },
    {
      title: '典型用途',
      body: '因为访问根结点时它的左右子树已经处理完毕，后序遍历很适合“先算孩子、再算父亲”的场景，例如求树高、统计结点数、释放整棵树、由表达式树生成后缀表达式。',
    },
    {
      title: '易错点',
      body: '访问语句必须放在两次递归之后；如果把输出写成“根-左-右”，得到的就是前序；递归出口仍然要最先判断。',
    },
  ],
  oj: [],
  related: ['tree/preorder', 'tree/inorder', 'tree/level-order'],
  chapter: 'tree',
  status: 'ready',
});
