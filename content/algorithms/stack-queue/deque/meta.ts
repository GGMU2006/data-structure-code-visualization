import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/deque',
  title: '双端队列',
  category: 'stack-queue',
  subtitle: '队头队尾都能进出：front 前插、rear 后插，两端出队都不用搬元素。',
  difficulty: 2,
  tags: ['队列', '双端队列', '指针'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（按下标奇偶交替从队头 / 队尾插入）',
    presets: [
      { name: '6 个元素', text: '6\n1 2 3 4 5 6' },
      { name: '5 个元素', text: '5\n10 20 30 40 50' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '5 3 6 4\n1 2',
  complexity: {
    time: '两端插入 / 删除均为 O(1)',
    space: 'O(n)',
  },
  sections: [
    {
      title: '算法思想',
      body: '双端队列（deque）允许在队头和队尾两端插入和删除。实现时用 front 指向第一个元素、rear 指向最后一个元素，维护的是闭区间 [front, rear]：队头插入是 front--，队尾插入是 rear++，删除则相反，全程不移动其他元素。',
    },
    {
      title: '适用场景',
      body: '滑动窗口最值（单调队列）、工作窃取调度、撤销栈与历史队列合体等场景都需要两端操作。用两个下标夹住一段连续区间，比链表少一半指针开销，还能按下标随机访问。',
    },
    {
      title: '易错点',
      body: '插入前先移动指针、删除前先取元素，顺序反了就会覆盖或漏掉元素；空队列的判定是 rear < front，不能只看 front == rear；下标可能变成负数，实际工程中要取模或先把 front 挪到数组中间。',
    },
  ],
  oj: [],
  related: ['stack-queue/circular-queue', 'stack-queue/monotonic-stack'],
  chapter: 'stack-queue',
  status: 'ready',
});
