import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/adj-matrix',
  title: '邻接矩阵存储',
  category: 'graph',
  subtitle: '用二维数组 G[i][j] 记下每对顶点之间的边，无向图沿对角线对称。',
  difficulty: 1,
  tags: ['图', '矩阵', '存储结构'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（顶点从 0 编号）',
    presets: [
      { name: '6 顶点 8 条边（教材样例）', text: '6 8\n0 1 2\n0 2 3\n1 3 4\n1 4 1\n2 4 5\n3 5 6\n4 5 2\n2 3 7' },
      { name: '6 顶点 5 条边（树形稀疏图）', text: '6 5\n0 1 1\n1 2 2\n2 3 3\n3 4 4\n4 5 5' },
      { name: '3-node triangle (three-entry sample)', text: '3 3\n0 1 10\n1 2 15\n0 2 30' },
      { name: '4-node triangle + isolated vertex', text: '4 3\n0 1 1\n1 2 1\n0 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    '0 2 3 0 0 0\n2 0 0 4 1 0\n3 0 0 7 5 0\n0 4 7 0 0 6\n0 1 5 0 0 2\n0 0 0 6 2 0',
  complexity: {
    time: '建表 O(m)，判断两顶点是否相邻 O(1)',
    space: 'O(n²) 个存储单元',
  },
  sections: [
    {
      title: '存储思想',
      body: '把顶点编号 0 到 n-1，开一个 n×n 的二维数组：G[i][j] 存边 (i,j) 的权值，0 表示没有边。无向图满足 G[i][j] = G[j][i]，所以一条边要写两个位置；有向图只写 G[u][v] 一个位置。',
    },
    {
      title: '适用场景',
      body: '邻接矩阵的空间固定为 O(n²)，与边数无关。图稠密（边接近 n²）时很划算，而且查询“i 与 j 是否相邻”只需一次下标访问；图稀疏时会浪费大量空间，更适合用邻接表。',
    },
    {
      title: '易错点',
      body: '一是忘记初始化，未使用的格子会留下随机值；二是无向图只写了一个方向，导致矩阵不对称；三是用 0 表示“无边”时，不能再用 0 作为合法边权，此时应改用一个不会出现的哨兵值。',
    },
  ],
  oj: [],
  related: ['graph/adj-list', 'graph/bfs', 'graph/prim'],
  chapter: 'graph',
  binding: { kind: 'graph', representation: 'matrix', variable: 'G', nFrom: 'input-first', directed: false, noEdge: 0 },
  status: 'ready',
});
