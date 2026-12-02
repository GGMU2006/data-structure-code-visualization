import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/tridiagonal-matrix',
  title: '三对角矩阵压缩存储',
  category: 'array-string',
  subtitle: '只有三条对角线非零，3n-2 个格子就够存。',
  difficulty: 3,
  tags: ['矩阵', '压缩存储', '三对角'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行阶数 n，接下来 n 行每行 n 个整数（三对角矩阵）',
    presets: [
      { name: '五阶三对角矩阵', text: '5\n4 1 0 0 0\n2 5 2 0 0\n0 3 6 3 0\n0 0 4 7 4\n0 0 0 5 8' },
      { name: '四阶三对角矩阵', text: '4\n6 1 0 0\n2 7 2 0\n0 3 8 3\n0 0 4 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'packed: 4 1 2 5 2 3 6 3 4 7 4 5 8\nA[3][2] = sa[8] = 4',
  complexity: {
    time: 'O(n²) 扫描整个矩阵，实际只写入 3n-2 个元素',
    space: 'O(n²) → O(n)',
  },
  sections: [
    {
      title: '压缩思路',
      body: '三对角矩阵只在主对角线、主对角线上方一条、下方一条上有非零元素，其余位置全为 0。第 0 行和第 n-1 行各只有 2 个非零元，其余 n-2 行各有 3 个，合计 2+2+3(n-2) = 3n-2 个。',
    },
    {
      title: '下标映射',
      body: '按行优先存放时，A[i][j]（|i-j|≤1）前面有 i-1 行的 3 个元素，加上第 i 行中位于 j 之前的 1 个（或 0 个），化简得 k = 2i + j（i、j 从 0 开始）。反过来，已知 k 时 i = (k+1)/3 取整，j = k - 2i。',
    },
    {
      title: '易错点',
      body: '压缩数组长度是 3n-2，不是 3n；k = 2i+j 只对带内元素成立，带外元素本身就是 0，不要套公式；边界行（第 0 行、第 n-1 行）只有 2 个元素，下标计算容易越界。',
    },
  ],
  oj: [],
  related: ['array-string/symmetric-matrix', 'array-string/triangular-matrix'],
  chapter: 'array-string',
  status: 'ready',
});
