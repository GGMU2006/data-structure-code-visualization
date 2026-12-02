import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/singly-insert',
  title: '单链表-按位插入',
  category: 'linear',
  subtitle: '找到第 pos-1 个结点，把新结点接到它后面，只需改两个指针。',
  difficulty: 2,
  tags: ['链表', '指针', '按位插入'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行插入位置 pos（1 基）与值 x',
    presets: [
      { name: '中间插入（pos=3）', text: '5\n10 20 30 40 50\n3 25' },
      { name: '表头插入（pos=1）', text: '4\n1 2 3 4\n1 0' },
      { name: '表尾插入（pos=5）', text: '4\n1 2 3 4\n5 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '10 20 25 30 40 50',
  complexity: {
    time: 'O(n)（主要花在找前驱）',
    space: 'O(1) 额外空间',
  },
  sections: [
    {
      title: '算法思想',
      body: '链表插入不需要移动元素，只要找到插入位置的前驱 pre，再做「node->next = pre->next; pre->next = node」两句赋值即可。因为要顺着指针走 pos-1 步才能找到 pre，所以整体时间仍是 O(n)。',
    },
    {
      title: '为什么要找前驱',
      body: '单链表只能沿 next 单向走，无法从某个结点回到它的前一个，所以要修改前驱的 next 指针就必须先把它拿在手里。找前驱时从头结点出发，是为了让 pos=1 也走同一条路径。',
    },
    {
      title: '易错点',
      body: '两句指针赋值顺序反了会丢失 pre 原来的后继；pos 的合法范围是 1..n+1，越界时 pre 会走到 NULL 再解引用；新结点申请后要立刻给 data 赋值。',
    },
  ],
  oj: [],
  related: ['linear/singly-delete', 'linear/singly-head'],
  chapter: 'linear',
  status: 'ready',
});
