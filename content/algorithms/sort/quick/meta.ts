import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/quick',
  title: '快速排序',
  category: 'sort',
  subtitle: '选一个基准，把区间分成“不大于”和“不小于”两半，再分别递归。',
  difficulty: 2,
  tags: ['交换排序', '分治', '不稳定'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '已有序（最坏情况）', text: '6\n1 2 3 4 5 6' },
      { name: '完全逆序', text: '6\n6 5 4 3 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: 'O(n log n) 平均，O(n²) 最坏（每次划分极不平衡）',
    space: 'O(log n) 递归栈',
    stable: false,
  },
  sections: [
    {
      title: '算法思想',
      body: '快速排序是分治的典型代表：在区间中选一个基准 pivot，把区间划分成两部分，左边都不大于基准、右边都不小于基准，基准落到最终位置；然后对左右两个子区间递归做同样的事。本实现用“挖坑法”，先保存 pivot，left 位置空出坑，右指针找到小于基准的元素填左坑，左指针找到大于基准的元素填右坑，交替直至两指针相遇。',
    },
    {
      title: '划分过程',
      body: '以区间第一个元素为基准时，一次划分的时间是 O(n)，共移动 n 次左右。平均情况下递归树深度 O(log n)，每层合计 O(n)，总时间 O(n log n)。基准的选择决定了性能：随机化或三数取中可以避免有序数据导致的最坏情况。',
    },
    {
      title: '易错点',
      body: '内层两个 while 都要带 low < high，否则指针会越界；比较要写成 A[high] >= pivot 与 A[low] <= pivot，让与基准相等的元素留在原地；递归的边界是 mid-1 与 mid+1，写错会死递归；快速排序不稳定，且递归实现需要 O(log n) 的栈空间。',
    },
  ],
  oj: [],
  related: ['sort/merge', 'sort/shell', 'sort/heap'],
  chapter: 'sort',
  status: 'ready',
});
