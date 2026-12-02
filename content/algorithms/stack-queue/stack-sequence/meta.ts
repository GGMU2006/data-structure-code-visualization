import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/stack-sequence',
  title: '顺序栈',
  category: 'stack-queue',
  subtitle: '用数组加一个栈顶指针 top，入栈 top++，出栈 top--。',
  difficulty: 1,
  tags: ['栈', '数组', '后进先出'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（依次入栈，随后全部出栈）',
    presets: [
      { name: '5 个元素', text: '5\n3 7 1 9 4' },
      { name: '3 个元素', text: '3\n2 5 8' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4 9 1 7 3',
  complexity: {
    time: '入栈 / 出栈 O(1)，建栈 O(n)',
    space: 'O(n)（容量固定，可能栈满）',
  },
  sections: [
    {
      title: '算法思想',
      body: '顺序栈把元素连续存放在数组里，用一个栈顶指针 top 记录栈顶位置。空栈时 top = -1，入栈是 top++ 后写 st[top]，出栈是取走 st[top] 后 top--。所有操作都发生在表尾，不需要移动任何元素。',
    },
    {
      title: '栈的约定',
      body: '本实现让 top 指向栈顶元素本身；另一种常见约定是 top 指向栈顶的下一个空位（空栈时 top = 0），两种写法都正确，但入栈出栈的语句要配套修改。栈满条件是 top == MAXSIZE-1。',
    },
    {
      title: '易错点',
      body: '出栈前必须判断 top >= 0，否则会读到越界下标；入栈前要判断栈是否已满；出栈只移动指针并不清空数组，所以“已出栈”的格子仍留着旧值，看代码时不要被它误导。',
    },
  ],
  oj: [],
  related: ['stack-queue/stack-link', 'stack-queue/bracket-match'],
  chapter: 'stack-queue',
  status: 'ready',
});
