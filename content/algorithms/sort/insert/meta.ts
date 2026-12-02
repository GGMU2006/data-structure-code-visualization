import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/insert',
  title: '直接插入排序',
  category: 'sort',
  subtitle: '把每个元素插入前面已经有序的区间，像整理手牌一样边比较边后移。',
  difficulty: 1,
  tags: ['插入排序', '稳定', '就地'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '已有序（最好情况）', text: '6\n1 2 3 4 5 6' },
      { name: '完全逆序（最坏情况）', text: '6\n6 5 4 3 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: 'O(n²) 平均/最坏，O(n) 最好（原序列已有序）',
    space: 'O(1)',
    stable: true,
  },
  sections: [
    {
      title: '算法思想',
      body: '整个序列被分成“有序区”和“无序区”两部分。初始时有序区只有 A[0]。每一轮取出无序区的第一个元素 key，在有序区里从后往前找它的位置：比 key 大的元素依次后移一位，腾出的空位就是 key 的落点。n-1 轮之后整个序列有序。',
    },
    {
      title: '为什么稳定',
      body: '后移的条件是 A[j] > key 而不是 A[j] >= key，相等的元素不会被跨过，因此相同关键字的相对次序保持不变，直接插入排序是稳定排序。',
    },
    {
      title: '易错点',
      body: '内层循环的边界必须同时判断 j >= 0，否则 key 比所有元素都小时会访问 A[-1]；循环结束后落点是 j+1 而不是 j；每轮必须先保存 key = A[i]，因为 A[i] 会被后移的元素覆盖。',
    },
  ],
  oj: [],
  related: ['sort/binary-insert', 'sort/shell', 'sort/bubble'],
  chapter: 'sort',
  status: 'ready',
});
