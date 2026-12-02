import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/singly-tail',
  title: '单链表-尾插法建表',
  category: 'linear',
  subtitle: '带头结点的单链表：新结点接到尾指针之后，始终保持表尾可达。',
  difficulty: 2,
  tags: ['链表', '指针', 'malloc'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（依次插入表尾）',
    presets: [
      { name: '5 个结点', text: '5\n10 20 30 40 50' },
      { name: '3 个结点', text: '3\n7 8 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '10 20 30 40 50',
  complexity: {
    time: 'O(n)',
    space: 'O(n)',
  },
  sections: [
    {
      title: '为什么需要尾指针',
      body: '只带头指针时，每次尾插都要从头遍历到表尾，n 次插入是 O(n²)。多维护一个 tail 指针后，尾插退化为常数次指针操作，建表整体 O(n)。',
    },
    {
      title: '指针变化顺序',
      body: '先把 node 的 next 置为 NULL，再执行 tail->next = node，最后 tail = node。顺序不能反：如果先把 tail 前移，就丢失了原表尾的 next 指针。',
    },
    {
      title: '易错点',
      body: '不带头结点时需要特判空表；带头结点时头结点不参与数据输出；循环变量 i 每次分配新结点，n 次共 malloca 了 n+1 个结点。',
    },
  ],
  oj: [],
  related: ['linear/singly-head', 'linear/reverse'],
  chapter: 'linear',
  status: 'ready',
});
