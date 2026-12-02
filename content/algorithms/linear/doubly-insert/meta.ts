import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/doubly-insert',
  title: '双链表-插入与删除',
  category: 'linear',
  subtitle: '每个结点带 prev 与 next 两个指针，插入删除都要维护两个方向。',
  difficulty: 2,
  tags: ['链表', '双链表', '指针'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行插入位置 pos 与值 x，第四行删除位置 dpos',
    presets: [
      { name: '中间插入再删除', text: '4\n1 2 3 4\n2 9\n4' },
      { name: '表尾插入再删表头', text: '5\n10 20 30 40 50\n6 60\n1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '1 9 2 3 4\ndeleted 3\n1 9 2 4',
  complexity: {
    time: 'O(n)（找位置 O(n)，改指针 O(1)）',
    space: 'O(1) 额外空间',
  },
  sections: [
    {
      title: '算法思想',
      body: '双链表结点同时保存前驱和后继，插入时要改四个指针：node 认下 pre 与后继，后继把 prev 改回 node，pre 把 next 改成 node。删除则相反：pre->next 绕过 q，再让 q 的后继把 prev 指回 pre。',
    },
    {
      title: '与单链表的区别',
      body: '单链表删除只能靠前驱，双链表拿着结点本身就能删除（q->prev->next = q->next），这是「按值删除」「LRU 缓存」等场景偏爱双链表的原因。代价是每个结点多一个指针的存储开销。',
    },
    {
      title: '易错点',
      body: '改指针时要注意顺序，先保存 pre->next（后继）再改 pre->next，否则后继丢失；表尾插入与删除时后继为 NULL，必须判空再访问 prev 字段；删除后同样要 free。',
    },
  ],
  oj: [],
  related: ['linear/singly-insert', 'linear/singly-delete'],
  chapter: 'linear',
  status: 'ready',
});
