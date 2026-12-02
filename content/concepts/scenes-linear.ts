import type { ConceptScene } from './scene-types';

/** 线性结构：数组、链表、栈、队列。 */
export const LINEAR_SCENES: Record<string, ConceptScene> = {
  'linked-list': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '结点 = 数据 + next 指针',
        note: '链表不要求连续内存。每个结点自己保存数据和下一个结点的地址；head 只记住第一个结点，顺着 next 就能走完整条链。',
        nodes: [
          { id: 'head', x: 80, y: 170, label: 'head', sub: '指针变量', kind: 'pill', tone: 'cyan' },
          { id: 'a', x: 260, y: 150, label: '10', sub: 'next', tone: 'amber' },
          { id: 'b', x: 470, y: 150, label: '20', sub: 'next', tone: 'amber' },
          { id: 'c', x: 680, y: 150, label: '30', sub: 'next = NULL', tone: 'violet' },
          { id: 'null', x: 810, y: 250, label: 'NULL', kind: 'pill', tone: 'muted' },
        ],
        edges: [
          { from: 'head', to: 'a', label: 'head' },
          { from: 'a', to: 'b', label: 'next' },
          { from: 'b', to: 'c', label: 'next' },
          { from: 'c', to: 'null', dashed: true, label: 'next' },
        ],
      },
      {
        title: '尾插：先找尾，再挂新结点',
        note: '有 tail 指针时，尾插是 O(1)：让 tail->next 指向新结点，再把 tail 移到新结点。没有 tail 就要从头走 O(n)。',
        nodes: [
          { id: 'head', x: 70, y: 150, label: 'head', kind: 'pill', tone: 'cyan' },
          { id: 'a', x: 230, y: 130, label: '10', sub: 'next', tone: 'amber' },
          { id: 'b', x: 410, y: 130, label: '20', sub: 'next', tone: 'amber' },
          { id: 'tail', x: 410, y: 280, label: 'tail', sub: '指向尾结点', kind: 'pill', tone: 'green' },
          { id: 'n', x: 620, y: 130, label: '40', sub: 'next = NULL', tone: 'cyan' },
        ],
        edges: [
          { from: 'head', to: 'a' },
          { from: 'a', to: 'b', label: 'next' },
          { from: 'b', to: 'n', label: 'tail->next', tone: 'green' },
          { from: 'tail', to: 'b', dashed: true, label: 'tail' },
        ],
      },
      {
        title: '插入：只改指针，不搬数据',
        note: '在 p 后面插入 s：先让 s->next = p->next，再让 p->next = s。顺序反过来会丢掉后半条链——这是链表题最常见的指针错误。',
        nodes: [
          { id: 'p', x: 220, y: 130, label: 'p', sub: '前驱', tone: 'green' },
          { id: 'a', x: 330, y: 130, label: '20', sub: 'next', tone: 'amber' },
          { id: 's', x: 330, y: 300, label: '25', sub: '新结点', tone: 'cyan' },
          { id: 'c', x: 540, y: 130, label: '30', sub: 'next', tone: 'violet' },
        ],
        edges: [
          { from: 'a', to: 'c', label: 'p->next（旧）', dashed: true },
          { from: 's', to: 'c', label: 's->next', tone: 'cyan' },
          { from: 'a', to: 's', label: 'p->next = s', tone: 'green' },
          { from: 'p', to: 'a', dashed: true },
        ],
      },
      {
        title: '反转：三根指针轮换',
        note: 'prev 记录已经反转的前半段，cur 是当前结点，next 先保存后半段。每轮把 cur->next 指向 prev，然后三根指针整体后移。',
        nodes: [
          { id: 'prev', x: 120, y: 110, label: 'prev', sub: 'NULL', kind: 'pill', tone: 'muted' },
          { id: 'cur', x: 340, y: 110, label: 'cur', sub: '当前', kind: 'pill', tone: 'cyan' },
          { id: 'next', x: 560, y: 110, label: 'next', sub: '保存后半段', kind: 'pill', tone: 'green' },
          { id: 'a', x: 300, y: 280, label: '10', sub: 'next', tone: 'amber' },
          { id: 'b', x: 480, y: 280, label: '20', sub: 'next', tone: 'amber' },
          { id: 'c', x: 660, y: 280, label: '30', sub: 'next', tone: 'violet' },
        ],
        edges: [
          { from: 'a', to: 'b', label: 'next' },
          { from: 'b', to: 'c', label: 'next' },
          { from: 'cur', to: 'a', dashed: true, label: 'cur' },
          { from: 'next', to: 'b', dashed: true, label: 'next' },
        ],
      },
      {
        title: '链表 vs 顺序表',
        note: '链表插入/删除 O(1)（已拿到前驱），查找 O(n)；顺序表随机访问 O(1)，插入/删除要搬元素 O(n)。选哪种，取决于你更常“按下标访问”还是“频繁插删”。',
        nodes: [
          { id: 'l', x: 130, y: 120, label: '链表', sub: '指针串联', kind: 'pill', tone: 'cyan' },
          { id: 'l1', x: 80, y: 240, label: '访问 O(n)', tone: 'amber' },
          { id: 'l2', x: 80, y: 330, label: '插删 O(1)', tone: 'green' },
          { id: 'a', x: 560, y: 120, label: '顺序表', sub: '连续内存', kind: 'pill', tone: 'violet' },
          { id: 'a1', x: 560, y: 240, label: '访问 O(1)', tone: 'green' },
          { id: 'a2', x: 560, y: 330, label: '插删 O(n)', tone: 'amber' },
        ],
      },
    ],
  },
};
