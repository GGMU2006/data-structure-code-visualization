import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/symmetric-matrix',
  title: '对称矩阵压缩存储',
  category: 'array-string',
  subtitle: '只存下三角，上三角元素通过 A[i][j]=A[j][i] 反查。',
  difficulty: 2,
  tags: ['矩阵', '压缩存储', '下三角'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行阶数 n，接下来 n 行每行 n 个整数（对称矩阵）',
    presets: [
      { name: '四阶对称矩阵', text: '4\n5 1 2 3\n1 6 4 7\n2 4 8 9\n3 7 9 10' },
      { name: '三阶对称矩阵', text: '3\n4 2 1\n2 5 3\n1 3 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'packed: 5 1 6 2 4 8 3 7 9 10\nA[1][3] = sa[7] = 7',
  complexity: {
    time: 'O(n²)，按行扫描下三角',
    space: 'O(n²) → O(n(n+1)/2)，几乎节省一半',
  },
  sections: [
    {
      title: '压缩思路',
      body: '对称矩阵满足 A[i][j] = A[j][i]，n 阶矩阵只有 n(n+1)/2 个独立元素。按行优先只存下三角（含主对角线）即可，上三角元素访问时交换两个下标转成下三角。',
    },
    {
      title: '下标映射',
      body: '第 i 行之前共有 1+2+…+i = i(i+1)/2 个元素，本行元素从 j=0 排到 j=i，所以一维下标 k = i(i+1)/2 + j（i≥j，下标从 0 开始）。访问上三角 A[i][j]（i<j）时用 k = j(j+1)/2 + i。若题目下标从 1 开始，公式为 k = i(i-1)/2 + j。',
    },
    {
      title: '易错点',
      body: '公式里的 i 必须是较大（或相等）的那个下标；行列写反会把元素取错；压缩数组的长度是 n(n+1)/2，不是 n²。',
    },
  ],
  oj: [],
  related: ['array-string/triangular-matrix', 'array-string/array-address'],
  chapter: 'array-string',
  status: 'ready',
});
