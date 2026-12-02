import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/array-address',
  title: '二维数组-行优先地址计算',
  category: 'array-string',
  subtitle: '行优先存储：前 i 行整行跳过，第 i 行再数 j 个元素。',
  difficulty: 1,
  tags: ['数组', '地址计算', '行优先'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行 6 个整数 m n base size i j（行数、列数、基址、元素字节数、目标行列）',
    presets: [
      { name: '4 行 5 列 / 取 A[2][3]', text: '4 5 1000 4 2 3' },
      { name: '6 行 6 列 / 取 A[4][5]', text: '6 6 2000 2 4 5' },
      { name: '3 行 4 列 / 取 A[1][2]', text: '3 4 500 4 1 2' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'k = 2 * 5 + 3 = 13\nLOC(A[2][3]) = 1000 + 13 * 4 = 1052',
  complexity: {
    time: 'O(1)，由下标直接算出地址',
    space: 'O(m·n)，存下整个二维数组',
  },
  sections: [
    {
      title: '行优先的线性化',
      body: '二维数组在内存里是一维连续存放的。行优先（C 语言采用）规定：先放完第 0 行，再放第 1 行，依此类推。因此 A[i][j] 前面有 i 整行共 i·n 个元素，再加上本行前面的 j 个，线性下标 k = i·n + j。',
    },
    {
      title: '地址公式',
      body: '设基址为 base、每个元素占 size 个字节，则 LOC(A[i][j]) = base + (i·n + j)·size。如果采用列优先（如 Fortran），公式变成 k = j·m + i，把 m 与 n 的角色互换即可。',
    },
    {
      title: '易错点',
      body: 'i·n 中的 n 是列数而不是行数；行列都从 0 开始时公式才是 i·n+j，若题目从 1 开始编号，要先把下标减 1；元素字节数容易漏乘，最后得到的才是字节地址。',
    },
  ],
  oj: [],
  related: ['array-string/symmetric-matrix', 'array-string/tridiagonal-matrix'],
  chapter: 'array-string',
  status: 'ready',
});
