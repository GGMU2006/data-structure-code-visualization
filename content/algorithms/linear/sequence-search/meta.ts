import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/sequence-search',
  title: '顺序表-按值查找',
  category: 'linear',
  subtitle: '从头到尾逐个和 key 比较，命中就返回位序，否则查找失败。',
  difficulty: 1,
  tags: ['数组', '查找', 'O(n)'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行待查找的值 key',
    presets: [
      { name: '命中的情况', text: '6\n7 13 25 31 42 58\n31' },
      { name: '查不到的情况', text: '6\n7 13 25 31 42 58\n99' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4',
  complexity: {
    time: 'O(n)（平均比较 (n+1)/2 次）',
    space: 'O(1) 额外空间',
  },
  sections: [
    {
      title: '算法思想',
      body: '顺序表支持随机访问，但元素之间没有任何大小关系，只能从表头开始逐个比较。一旦 A[i] == key 就记下位序 i+1 并跳出，整个表看完还没有命中就说明查找失败。',
    },
    {
      title: '为什么不能更快',
      body: '顺序查找不要求表有序，代价是比较次数多；如果表按关键字有序，就可以改用折半查找把时间降到 O(log n)。所以「有序」这个信息能换来速度。',
    },
    {
      title: '易错点',
      body: '返回的是位序（从 1 开始）还是下标（从 0 开始）要统一；找到后别忘了 break，否则会继续比较；用 idx = 0 当失败标记时，要保证位序不会等于 0。',
    },
  ],
  oj: [],
  related: ['search/linear-sentinel', 'search/binary-search'],
  chapter: 'linear',
  status: 'ready',
});
