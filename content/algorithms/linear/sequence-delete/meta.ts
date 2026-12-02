import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/sequence-delete',
  title: '顺序表-删除',
  category: 'linear',
  subtitle: '删掉第 pos 个元素后，让后面的元素依次前移一位并缩短表长。',
  difficulty: 1,
  tags: ['数组', '移动元素', 'O(n)'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行删除位置 pos（1 基）',
    presets: [
      { name: '删除第 3 个', text: '5\n10 20 30 40 50\n3' },
      { name: '删除表头', text: '4\n1 2 3 4\n1' },
      { name: '删除表尾', text: '4\n1 2 3 4\n4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'deleted 30\n10 20 40 50',
  complexity: {
    time: 'O(n)（平均移动 (n-1)/2 个元素）',
    space: 'O(1) 额外空间',
  },
  sections: [
    {
      title: '算法思想',
      body: '删除 A[pos-1] 之后，下标 pos-1 就成了一个空洞，必须让后面的元素整体向前补位，才能保持「逻辑相邻即物理相邻」。移动从前往后进行（i 从 pos 递增到 n-1），否则会把还没处理的元素覆盖掉。',
    },
    {
      title: '复杂度',
      body: '删除表尾元素移动 0 次，删除表头元素移动 n-1 次，平均 (n-1)/2 次，时间 O(n)。被删元素的值先存进变量 del，再打印出来，删除本身不改变容量。',
    },
    {
      title: '易错点',
      body: '循环从 i = pos 开始，而不是 pos-1；不要忘记 n--，否则表尾会残留一个已经逻辑删除的值；删除前要先判断 pos 是否在 1..n 范围内。',
    },
  ],
  oj: [],
  related: ['linear/sequence-insert', 'linear/sequence-search'],
  chapter: 'linear',
  status: 'ready',
});
