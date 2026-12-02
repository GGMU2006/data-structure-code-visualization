import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/merge',
  title: '归并排序',
  category: 'sort',
  subtitle: '二分到单元素，再两两合并有序段，用辅助数组换稳定与 O(n log n)。',
  difficulty: 2,
  tags: ['归并排序', '分治', '稳定'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '完全逆序', text: '6\n6 5 4 3 2 1' },
      { name: '含相等元素', text: '6\n4 2 4 1 2 3' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: 'O(n log n) 任意情况',
    space: 'O(n) 辅助数组 + O(log n) 递归栈',
    stable: true,
  },
  sections: [
    {
      title: '算法思想',
      body: '归并排序把“排序一个区间”拆成“排序左半、排序右半、合并两个有序段”三个子问题，递归到区间只剩一个元素时天然有序。合并时用两个指针分别扫描左右两段，每次把较小的那个写入辅助数组，最后把辅助数组复制回原数组。',
    },
    {
      title: '合并与复杂度',
      body: '长度为 n 的区间每层合并的总代价是 O(n)，递归树共 log n 层，因此任意输入下都是 O(n log n)，这是它相对快速排序的最大优势。代价是需要一个长度为 n 的辅助数组，空间 O(n)。合并时若取 A[i] <= A[j] 则先取左段，相同关键字不会换序，所以是稳定排序。',
    },
    {
      title: '易错点',
      body: '合并的循环条件要同时检查 i <= mid 与 j <= right，某一段先耗尽后要把另一段剩余元素整段搬完；复制回原数组的范围是 [left, right] 而不是 [0, n-1]；中点写成 (left+right)/2，注意递归边界否则栈溢出；递归版需要 O(n) 辅助空间，不能就地完成。',
    },
  ],
  oj: [],
  related: ['sort/quick', 'sort/heap', 'sort/insert'],
  chapter: 'sort',
  status: 'ready',
});
