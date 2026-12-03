import source from './main.cpp?raw';
import vectorSource from './main-vector.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/matrix-transpose',
  title: '矩阵转置',
  category: 'array-string',
  subtitle: '把 A[i][j] 写到 B[j][i]，行列互换，观察原矩阵和转置矩阵同步变化。',
  difficulty: 1,
  tags: ['二维数组', '矩阵', '下标映射'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  variants: [
    { id: 'vector', label: 'vector 写法', entry: 'main-vector.cpp', files: { 'main-vector.cpp': vectorSource }, expectedOutput: '1 4 \n2 5 \n3 6 ' },
  ],
  input: {
    label: '输入格式：第一行 n m（1..8），接下来 n 行每行 m 个整数；超限会给出诊断并结束',
    presets: [
      { name: '2×3 矩阵', text: '2 3\n1 2 3\n4 5 6' },
      { name: '3×3 矩阵', text: '3 3\n1 2 3\n4 5 6\n7 8 9' },
      { name: '3×2 矩阵', text: '3 2\n1 2\n3 4\n5 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '1 4 \n2 5 \n3 6 ',
  complexity: {
    time: 'O(n·m)',
    space: 'O(n·m)',
  },
  sections: [
    { title: '下标映射', body: '原矩阵 A 是 n 行 m 列，转置矩阵 B 是 m 行 n 列；B[j][i] 正好接收 A[i][j]。写入时先写行下标 j，再写列下标 i。' },
    { title: '遍历顺序', body: '按 A 的行优先顺序扫描即可，每个元素只写一次；B 的填充顺序不是行优先，但最终每个位置都由唯一一个 A[i][j] 决定。' },
    { title: '易错点', body: '不要把 B 也开成 n×m；输出时 B 有 m 行 n 列；如果原地转置方阵，只能处理上三角并交换 A[i][j] 与 A[j][i]。' },
  ],
  oj: [],
  related: ['array-string/array-address', 'array-string/symmetric-matrix'],
  chapter: 'array-string',
  status: 'ready',
});
