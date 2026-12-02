import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/singly-delete',
  title: '单链表-删除结点',
  category: 'linear',
  subtitle: '把前驱的 next 指向待删结点的后继，再把结点 free 掉。',
  difficulty: 2,
  tags: ['链表', '指针', 'free'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行删除位置 pos（1 基）',
    presets: [
      { name: '删除第 3 个', text: '5\n10 20 30 40 50\n3' },
      { name: '删除表头结点', text: '4\n1 2 3 4\n1' },
      { name: '删除表尾结点', text: '4\n1 2 3 4\n4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'deleted 30\n10 20 40 50',
  complexity: {
    time: 'O(n)（主要花在找前驱）',
    space: 'O(1) 额外空间',
  },
  sections: [
    {
      title: '算法思想',
      body: '要删掉某个结点 q，必须让它的前驱 pre 绕过它：pre->next = q->next。单链表没有指向前驱的指针，所以还是得从头结点走 pos-1 步把 pre 找到，删除动作本身只有 O(1)。',
    },
    {
      title: '为什么要 free',
      body: '结点是 malloc 出来的堆空间，摘链只是把它从链表里摘出来，不 free 就再也没人能找到它，形成内存泄漏。先保存 q->data 再 free，可以避免访问已释放的内存。',
    },
    {
      title: '易错点',
      body: '先改 pre->next 就再也找不到 q 的地址，无法 free，所以要用临时指针 q 先记住它；删除表尾结点时 q->next 是 NULL，直接赋给 pre->next 正好表示新表尾；pos 越界会访问空指针。',
    },
  ],
  oj: [],
  related: ['linear/singly-insert', 'linear/singly-tail'],
  chapter: 'linear',
  status: 'ready',
});
