import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/shell',
  title: '希尔排序',
  category: 'sort',
  subtitle: '按逐渐缩小的增量分组做插入排序，让元素大步靠近目标位置。',
  difficulty: 2,
  tags: ['插入排序', '增量序列', '不稳定'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '完全逆序', text: '6\n6 5 4 3 2 1' },
      { name: '基本有序', text: '8\n1 2 4 3 5 6 8 7' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: '依赖增量序列，本实现（每次折半）约 O(n^1.3)～O(n²)',
    space: 'O(1)',
    stable: false,
  },
  sections: [
    {
      title: '算法思想',
      body: '直接插入排序在序列基本有序时非常快，希尔排序就先用较大的增量把序列“粗调”成基本有序，再逐步缩小增量。每轮把所有下标相差 gap 的元素看成一组，组内做直接插入排序；gap 折半到 1 时就是一次普通的直接插入排序。',
    },
    {
      title: '增量序列',
      body: '本例使用 Shell 原始增量 n/2、n/4、…、1。增量序列的选取直接影响效率：Hibbard 增量 2^k-1、Sedgewick 增量等能把最坏情况降得更低。增量必须最后落到 1，否则不能保证有序。',
    },
    {
      title: '易错点',
      body: '组内插入的移动步长是 gap 而不是 1；内层 while 的下标边界是 j >= 0；希尔排序会跨组交换元素，相同关键字的相对次序可能改变，因此是不稳定排序；增量不能取 0 造成死循环。',
    },
  ],
  oj: [],
  related: ['sort/insert', 'sort/binary-insert', 'sort/quick'],
  chapter: 'sort',
  status: 'ready',
});
