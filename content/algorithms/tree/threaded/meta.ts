import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/threaded',
  title: '线索二叉树-中序线索化',
  category: 'tree',
  subtitle: '把空指针改成前驱/后继线索，中序遍历不再需要递归。',
  difficulty: 2,
  tags: ['线索二叉树', '中序', '指针'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行先序序列，-1 表示空子树',
    presets: [
      { name: '五结点样例', text: '1 2 4 -1 -1 5 -1 -1 3 -1 -1' },
      { name: '四结点样例', text: '5 3 1 -1 -1 -1 9 -1 -1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'threaded inorder: 4 2 5 1 3',
  complexity: {
    time: '线索化 O(n)，沿线索遍历 O(n)',
    space: '线索化 O(h) 递归栈；遍历只用 O(1) 额外空间',
  },
  sections: [
    {
      title: '为什么需要线索',
      body: '二叉链表中有 n+1 个空指针域被浪费。线索化把这些空指针利用起来：结点没有左孩子时，让左指针指向中序前驱；没有右孩子时，让右指针指向中序后继，并用 ltag/rtag 区分“孩子”还是“线索”。',
    },
    {
      title: '线索化的过程',
      body: '按中序顺序访问结点，用一个全局指针 pre 记录刚刚访问过的结点。若当前结点左指针为空，就把它指向 pre 并置 ltag=1；若 pre 的右指针为空，就把它指向当前结点并置 rtag=1。最后 pre 前移，继续递归右子树。',
    },
    {
      title: '易错点',
      body: '必须先线索化左子树再处理当前结点，顺序错了线索就全乱；改指针之前要先用 ltag/rtag 判断原来是孩子还是线索；遍历时“右孩子”可能是线索，要看 rtag 决定是顺着线索走还是找右子树的最左结点。',
    },
  ],
  oj: [],
  related: ['tree/inorder', 'tree/preorder'],
  chapter: 'tree',
  status: 'ready',
});
