import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/triangular-matrix',
  title: '三角矩阵压缩存储',
  category: 'array-string',
  subtitle: '下三角逐行存储，上三角的常量只占最后一个格子。',
  difficulty: 2,
  tags: ['矩阵', '压缩存储', '三角矩阵'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行阶数 n，接下来 n 行每行 n 个整数（下三角矩阵，上三角为同一常量）',
    presets: [
      { name: '四阶下三角矩阵', text: '4\n5 9 9 9\n1 6 9 9\n2 4 8 9\n3 7 9 10' },
      { name: '三阶下三角矩阵', text: '3\n3 7 7\n1 4 7\n2 5 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'packed: 5 1 6 2 4 8 3 7 9 10 9\nA[0][3] = sa[10] = 9',
  complexity: {
    time: 'O(n²)，按行扫描下三角',
    space: 'O(n²) → O(n(n+1)/2 + 1)',
  },
  sections: [
    {
      title: '压缩思路',
      body: '三角矩阵分上三角和下三角两种：以本题的下三角矩阵为例，主对角线以下（含对角线）元素各不相同，而主对角线以上的元素全部等于同一个常量 c。因此只需存下三角的 n(n+1)/2 个元素，再额外用 1 个格子存常量 c。',
    },
    {
      title: '下标映射',
      body: '下三角 A[i][j]（i≥j）对应 k = i(i+1)/2 + j；上三角元素一律取常量槽 sa[n(n+1)/2]。若存的是上三角矩阵，则公式换成按列编号，常量槽同样放在最后。',
    },
    {
      title: '易错点',
      body: '常量槽的位置是压缩数组的最后一个下标，容易少加 1；上三角元素不能按公式套用，否则会读到别的元素；下三角与上三角的存储顺序不要混用。',
    },
  ],
  oj: [],
  related: ['array-string/symmetric-matrix', 'array-string/tridiagonal-matrix'],
  chapter: 'array-string',
  status: 'ready',
});
