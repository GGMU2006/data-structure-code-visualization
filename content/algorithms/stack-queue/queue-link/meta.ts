import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/queue-link',
  title: '链队列',
  category: 'stack-queue',
  subtitle: '队头 front 与队尾 rear 各管一头：尾部插入、头部删除，都是 O(1)。',
  difficulty: 2,
  tags: ['队列', '链表', '先进先出'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（依次入队，随后全部出队）',
    presets: [
      { name: '5 个元素', text: '5\n10 20 30 40 50' },
      { name: '3 个元素', text: '3\n4 5 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '10 20 30 40 50',
  complexity: {
    time: '入队 / 出队 O(1)',
    space: 'O(n)',
  },
  sections: [
    {
      title: '算法思想',
      body: '队列两头都在动：队尾进、队头出。所以链表要同时维护两个指针——rear 负责尾插，front 负责删除头结点之后的第一个结点。加上头结点后，空队列出队、只剩一个元素等边界情况都不需要特判。',
    },
    {
      title: '为什么要维护 rear',
      body: '如果只有头指针，每次入队都要从头遍历到尾，n 次入队就是 O(n²)。多存一个 rear，尾插就退化成常数次指针操作，这正是「用空间换时间」的典型做法。',
    },
    {
      title: '易错点',
      body: '删掉最后一个结点后必须让 rear = front，否则 rear 指向已释放的内存；出队时 front 本身不动，改的是 front->next；判空条件是 front->next == NULL，而不是 front == NULL。',
    },
  ],
  oj: [],
  related: ['stack-queue/circular-queue', 'linear/singly-tail'],
  chapter: 'stack-queue',
  status: 'ready',
});
