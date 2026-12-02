import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/kruskal',
  title: 'Kruskal 最小生成树',
  category: 'graph',
  subtitle: '边按权值从小到大排队，用并查集判断每条边会不会成环。',
  difficulty: 3,
  tags: ['最小生成树', '并查集', '贪心'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（无向带权边，顶点从 0 编号）',
    presets: [
      { name: '6 顶点 10 条边（教材样例）', text: '6 10\n0 1 6\n0 2 1\n0 3 5\n1 2 5\n1 4 3\n2 3 5\n2 4 6\n2 5 4\n3 5 2\n4 5 6' },
      { name: '6 顶点 7 条边（更稀疏）', text: '6 7\n0 1 1\n1 2 2\n2 3 3\n3 4 4\n4 5 5\n0 5 10\n1 4 8' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    '0 - 2 : 1\n3 - 5 : 2\n1 - 4 : 3\n2 - 5 : 4\n1 - 2 : 5\ntotal = 15',
  complexity: {
    time: 'O(m log m)（排序）+ O(m α(n))（并查集）',
    space: 'O(n + m)：父数组与边表',
  },
  sections: [
    {
      title: '贪心策略',
      body: '把所有边按权值升序排列，依次考察每一条边：如果它的两个端点目前属于不同的连通块，就选入生成树并合并两块；否则说明这条边会与已选的边构成环，直接跳过。选满 n-1 条边时结束。',
    },
    {
      title: '并查集的作用',
      body: '“两端是否已经连通”等价于“两端在并查集中是否有同一个根”。find 一路向上找根并顺便压缩路径，使后续查询接近常数时间；union 只需把一棵树的根挂到另一棵树的根下面。整张图连通时最终只剩一棵树。',
    },
    {
      title: '与 Prim 的对比',
      body: 'Kruskal 按边贪心，适合稀疏图，主要开销在排序；Prim 按顶点贪心，适合稠密图，用邻接矩阵实现是 O(n²)。两者都依赖 MST 性质：权值最小的跨割边一定属于某棵最小生成树。',
    },
    {
      title: '易错点',
      body: '排序必须按权值升序且只交换边本身；判断成环要在一轮里用压缩后的根比较；选够 n-1 条边就该停止，若结束后不足 n-1 条说明图不连通，不存在生成树。',
    },
  ],
  oj: [],
  related: ['graph/prim', 'graph/union-find', 'graph/adj-list'],
  chapter: 'graph',
  status: 'ready',
});
