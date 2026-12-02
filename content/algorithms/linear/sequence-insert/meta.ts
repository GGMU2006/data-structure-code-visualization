import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/sequence-insert',
  title: '顺序表-插入',
  category: 'linear',
  subtitle: '先把插入点之后的元素整体后移一位，再填入新值并加长表。',
  difficulty: 1,
  tags: ['数组', '移动元素', 'O(n)'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行插入位置 pos（1 基）与值 x',
    presets: [
      { name: '中间插入（pos=3）', text: '5\n10 20 30 40 50\n3 25' },
      { name: '表尾插入（pos=5）', text: '4\n1 2 3 4\n5 9' },
      { name: '表头插入（pos=1）', text: '3\n7 8 9\n1 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '10 20 25 30 40 50',
  complexity: {
    time: 'O(n)（平均移动 n/2 个元素）',
    space: 'O(1) 额外空间',
  },
  sections: [
    {
      title: '算法思想',
      body: '顺序表的元素必须紧挨着存放，所以想在 pos 处插入，只能先把它及之后的元素统统向后挪一格，空出下标 pos-1，再写入新值，最后让表长加一。移动方向必须从后往前，否则前面的元素会把后面的覆盖掉。',
    },
    {
      title: '复杂度',
      body: '最好情况在表尾插入，移动 0 次；最坏在表头插入，移动 n 次；平均移动 n/2 次，所以时间是 O(n)。空间上只需要一个临时位置，是 O(1)。',
    },
    {
      title: '易错点',
      body: '循环上界是 i >= pos-1，写反了会多移一位；pos 的取值范围是 1..n+1，等于 n+1 就是追加到表尾；插入后忘了 n++ 会导致最后一个元素不被输出。',
    },
  ],
  oj: [],
  related: ['linear/sequence-delete', 'linear/sequence-traverse'],
  chapter: 'linear',
  status: 'ready',
});
