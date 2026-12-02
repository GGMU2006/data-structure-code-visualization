import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/reverse',
  title: '单链表-就地反转',
  category: 'linear',
  subtitle: '用 pre、p、r 三个指针边遍历边改向，原地把链表掉个头。',
  difficulty: 2,
  tags: ['链表', '指针', '就地反转'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（尾插建表后反转）',
    presets: [
      { name: '5 个结点', text: '5\n10 20 30 40 50' },
      { name: '4 个结点', text: '4\n1 2 3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '50 40 30 20 10',
  complexity: {
    time: 'O(n)',
    space: 'O(1)（不申请新结点）',
  },
  sections: [
    {
      title: '算法思想',
      body: '维护三个指针：pre 指向已经反转好的那段的表头，p 指向当前要处理的结点，r 暂存 p 的后继。每一轮把 p->next 改成 pre，然后三指针整体后移，直到 p 变成 NULL，此时 pre 就是新表头。',
    },
    {
      title: '为什么必须先保存 r',
      body: 'p->next 一旦改成 pre，原来的后继就再也找不到了，所以要在改向前先把 r = p->next 存下来。这是链表题里「先存后改」的典型套路。',
    },
    {
      title: '易错点',
      body: '循环结束后要把 head->next 指向 pre，否则头结点还连着已经被改向的旧首结点；pre 必须初始化为 NULL，它同时充当新表尾的结束标记；不要用递归或新建结点，题目要求就地 O(1) 空间。',
    },
  ],
  oj: [],
  related: ['linear/singly-head', 'linear/singly-tail'],
  chapter: 'linear',
  status: 'ready',
});
