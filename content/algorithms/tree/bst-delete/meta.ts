import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/bst-delete',
  title: '二叉排序树-删除',
  category: 'tree',
  subtitle: '分叶子、单孩子、双孩子三种情况，双孩子用中序后继替换。',
  difficulty: 3,
  tags: ['BST', '指针', '中序后继'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行待删除的关键字 key',
    presets: [
      { name: '删除根 45（双孩子）', text: '6\n45 24 53 12 37 93\n45' },
      { name: '删除叶子 12', text: '6\n45 24 53 12 37 93\n12' },
      { name: '删除单孩子结点 53', text: '6\n45 24 53 12 37 93\n53' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'inorder before: 12 24 37 45 53 93\ninorder after: 12 24 37 53 93',
  complexity: {
    time: 'O(h)，找结点与找后继都沿一条路径走',
    space: 'O(h)，递归栈深度为树高',
  },
  sections: [
    {
      title: '三种情况',
      body: '被删结点是叶子：直接摘掉，父结点对应指针置空。只有一个孩子：让孩子顶替自己的位置。左右孩子都有：在右子树里找最小结点（中序后继），把它的值抄到被删结点上，再转而删除那个后继结点——它一定没有左孩子，于是退化成前两种情况。',
    },
    {
      title: '为什么用中序后继',
      body: '中序后继是右子树中的最小值，用它替换被删结点后，仍满足“左小右大”：它比左子树所有结点大，又比右子树其余结点小。若改用左子树的最大值（中序前驱）同样可行，两种做法都保持有序性。',
    },
    {
      title: '易错点',
      body: '删除后必须把新的子树根接回父结点，否则整棵子树会丢失；双孩子情况不要真的把后继结点“搬走”，而是复制值后递归删除；删除操作不会改变其余结点的相对次序，中序序列只少一个元素。',
    },
  ],
  oj: [],
  related: ['tree/bst-insert', 'tree/bst-search'],
  chapter: 'bst-avl',
  status: 'ready',
});
