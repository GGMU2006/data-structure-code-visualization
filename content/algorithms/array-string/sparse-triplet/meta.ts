import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/sparse-triplet',
  title: '稀疏矩阵-三元组',
  category: 'array-string',
  subtitle: '只记非零元的（行、列、值），零元素全部省略。',
  difficulty: 2,
  tags: ['矩阵', '稀疏矩阵', '三元组'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 m n t（行数、列数、非零元个数），接下来 t 行每行 r c v',
    presets: [
      { name: '5×5 五个非零元', text: '5 5 5\n0 0 7\n0 4 3\n2 1 5\n3 3 8\n4 2 6' },
      { name: '4×5 四个非零元', text: '4 5 4\n0 1 4\n1 0 2\n2 3 6\n3 4 9' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'triplets:\n0 0 7\n0 4 3\n2 1 5\n3 3 8\n4 2 6',
  complexity: {
    time: 'O(t)，只处理非零元个数 t',
    space: 'O(t)，每个非零元固定 3 个整数',
  },
  sections: [
    {
      title: '为什么压缩',
      body: '稀疏矩阵的非零元很少。若按 m×n 的顺序存储，绝大多数格子都是 0，既浪费空间，做转置、加法时也要遍历大量无意义的零。三元组表只记录每个非零元的行号、列号和值，空间从 O(m·n) 降到 O(t)。',
    },
    {
      title: '三元组表的结构',
      body: '三元组表按行优先（同行再按列）排列，因此行号、列号整体是递增的。转置时把每个三元组的行列互换，再重新按行优先排序即可；因为行号变成了原来的列号，常用“按列统计个数 + 定位”的办法一次扫描完成重排。',
    },
    {
      title: '易错点',
      body: '行号、列号通常从 0 开始，与数组下标一致；三元组表的容量要按最大非零元个数开，不能只开 t；真正需要“稀疏”时才有优势，若 t 接近 m·n，反而不如直接存二维数组。',
    },
  ],
  oj: [],
  related: ['array-string/symmetric-matrix', 'array-string/array-address'],
  chapter: 'array-string',
  status: 'ready',
});
