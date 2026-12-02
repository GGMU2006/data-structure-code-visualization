import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/singly-head',
  title: '单链表-头插法（带头结点）',
  category: 'linear',
  subtitle: '每次都把新结点插在头结点之后，建表完成后顺序与输入相反。',
  difficulty: 2,
  tags: ['链表', '指针', '头插法'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（依次头插入表）',
    presets: [
      { name: '5 个结点', text: '5\n10 20 30 40 50' },
      { name: '3 个结点', text: '3\n7 8 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '50 40 30 20 10',
  complexity: {
    time: 'O(n)',
    space: 'O(n)',
  },
  sections: [
    {
      title: '算法思想',
      body: '头插法永远只和表头打交道：新结点 node 的 next 指向当前的首结点 head->next，再让 head->next 指向 node。每次插入都是常数次指针操作，所以建表是 O(n)，但得到的顺序与输入顺序相反。',
    },
    {
      title: '头结点的作用',
      body: '带头结点后，空表和非空表的插入代码完全一样，不需要为「第一个结点」单独写分支；同时 head 指针本身永远不变，只会修改 head->next。',
    },
    {
      title: '易错点',
      body: '两句赋值的顺序不能反：先 node->next = head->next 再 head->next = node，反了就丢掉原来的首结点；新结点必须 malloc 并置空 next，否则会访问到野指针。',
    },
  ],
  oj: [],
  related: ['linear/singly-tail', 'linear/reverse'],
  chapter: 'linear',
  status: 'ready',
});
