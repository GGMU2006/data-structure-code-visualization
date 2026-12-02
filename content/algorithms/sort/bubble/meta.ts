import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/bubble',
  title: '冒泡排序（优化版）',
  category: 'sort',
  subtitle: '相邻元素两两比较，逆序就交换；一趟至少确定一个元素的位置。',
  difficulty: 1,
  tags: ['交换排序', '稳定', '提前终止'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（9 个）', text: '9\n49 38 65 97 76 13 27 49 55' },
      { name: '已有序', text: '6\n1 2 3 4 5 6' },
      { name: '完全逆序（最坏）', text: '6\n6 5 4 3 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 55 65 76 97',
  complexity: {
    time: 'O(n²) 平均/最坏，O(n) 最好（已有序）',
    space: 'O(1)',
    stable: true,
  },
  sections: [
    {
      title: '算法思想',
      body: '每一趟从后往前比较相邻的两个元素，若逆序就交换。这样一趟下来，未排序区最靠前的元素一定是该区间的最小值，下一趟少比较一个元素。',
    },
    {
      title: '优化点',
      body: '若某一趟没有发生任何交换，说明整个序列已经有序，可以直接结束。对近似有序的数据，最好情况降到 O(n)。',
    },
    {
      title: '易错点',
      body: '内层循环边界是 j > i，不是 j >= i；交换后要更新 swapped；比较的是 A[j] 与 A[j-1] 的大小关系。',
    },
  ],
  oj: [],
  related: ['sort/select', 'sort/insert'],
  chapter: 'sort',
  status: 'ready',
});
