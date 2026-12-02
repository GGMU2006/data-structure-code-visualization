import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/circular-queue',
  title: '循环队列',
  category: 'stack-queue',
  subtitle: '把数组首尾相接，入队出队都靠取模后移，元素永远不用搬家。',
  difficulty: 2,
  tags: ['队列', '取模', '先进先出'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数入队，第三行出队个数 k，第四行 m，第五行 m 个整数再次入队',
    presets: [
      { name: '入队 6 → 出队 4 → 入队 3', text: '6\n10 20 30 40 50 60\n4\n3\n70 80 90' },
      { name: '入队 5 → 出队 2 → 入队 4', text: '5\n1 2 3 4 5\n2\n4\n6 7 8 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '10 20 30 40\ncount = 5\n50 60 70 80 90',
  complexity: {
    time: '入队 / 出队 O(1)',
    space: 'O(n)（容量固定，用取模复用空间）',
  },
  sections: [
    {
      title: '算法思想',
      body: '普通顺序队列出队后前面的空位再也用不上（假溢出），循环队列把数组看成一个环：rear = (rear+1) % MAXSIZE、front = (front+1) % MAXSIZE，走到末尾就绕回下标 0，空出来的格子可以继续接新元素。',
    },
    {
      title: '队空与队满',
      body: '队空是 front == rear；队满是 (rear+1) % MAXSIZE == front，也就是故意空出一个格子来区分空和满，所以容量为 MAXSIZE 的循环队列最多存 MAXSIZE-1 个元素。元素个数用 (rear - front + MAXSIZE) % MAXSIZE 计算。',
    },
    {
      title: '易错点',
      body: '取模时别忘了先加 MAXSIZE，否则 rear-front 为负会得到负数下标；判断队满不能用 rear == front；输出队列时下标要写成 (front + i) % MAXSIZE，不能直接写 front + i。',
    },
  ],
  oj: [],
  related: ['stack-queue/queue-link', 'stack-queue/deque'],
  chapter: 'stack-queue',
  status: 'ready',
});
