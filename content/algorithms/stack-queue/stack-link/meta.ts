import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/stack-link',
  title: '链栈',
  category: 'stack-queue',
  subtitle: '用单链表实现栈：栈顶就是表头，入栈出栈都是头插和删首结点。',
  difficulty: 2,
  tags: ['栈', '链表', 'malloc'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（依次入栈，随后全部出栈）',
    presets: [
      { name: '5 个元素', text: '5\n3 7 1 9 4' },
      { name: '4 个元素', text: '4\n11 22 33 44' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4 9 1 7 3',
  complexity: {
    time: '入栈 / 出栈 O(1)',
    space: 'O(n)（每个结点额外一个指针）',
  },
  sections: [
    {
      title: '算法思想',
      body: '栈只在一端进出，而链表的表头正是最方便进出的位置，所以链栈干脆把表头当栈顶：入栈就是头插（node->next = top; top = node），出栈就是删掉首结点。全程不需要头结点，top 为 NULL 就表示栈空。',
    },
    {
      title: '与顺序栈对比',
      body: '链栈按需 malloc，不存在栈满溢出，多个栈共享内存时也更灵活；代价是每个元素多一个指针的存储开销，并且结点分散在堆上，访问局部性差。顺序栈则相反：容量固定，但内存连续、实现最简单。',
    },
    {
      title: '易错点',
      body: '出栈时要用临时指针 p 记住原栈顶，否则 top 后移以后就找不到它、无法 free；判空条件是 top == NULL；入栈时新结点的 next 一定要指向旧栈顶，不能直接置空。',
    },
  ],
  oj: [],
  related: ['stack-queue/stack-sequence', 'linear/singly-head'],
  chapter: 'stack-queue',
  status: 'ready',
});
