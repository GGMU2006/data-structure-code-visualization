import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/bellman-ford',
  title: 'Bellman-Ford 最短路',
  category: 'graph',
  subtitle: '把所有边松弛 n-1 轮，负权边也能处理，还能顺带判断负权环。',
  difficulty: 3,
  tags: ['最短路', '负权', '松弛'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（有向边 u→v 的权值，源点为 0 号顶点）',
    presets: [
      { name: '5 顶点 10 条边（含负权，教材样例）', text: '5 10\n0 1 6\n0 2 7\n1 2 8\n1 3 5\n1 4 -4\n2 3 -3\n2 4 9\n3 1 -2\n4 0 2\n4 3 7' },
      { name: '4 顶点 4 条边（一条链）', text: '4 4\n0 1 1\n1 2 1\n2 3 1\n0 3 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 2 7 4 -2',
  complexity: {
    time: 'O(n·m)（按边表逐轮松弛）',
    space: 'O(n)：距离数组',
  },
  sections: [
    {
      title: '算法思想',
      body: '一条最短路径最多包含 n-1 条边。于是把所有边松弛 n-1 轮：每轮依次考察每条边 (u,v,w)，若 dist[u] + w < dist[v] 就更新 dist[v]。第 k 轮结束后，所有“最多用 k 条边”的最短路都已被求出；n-1 轮后全部到位。',
    },
    {
      title: '为什么能处理负权',
      body: 'Dijkstra 依赖“当前最小距离可以定稿”，负权边会打破这一点；Bellman-Ford 不做定稿，只是反复用已有结果去改进，因此负权边也能被正确利用。样例中 dist[4] 最终是 -2，正是靠负权边 1→4(-4) 与 3→1(-2) 叠加得到的。',
    },
    {
      title: '提前收敛与负权环',
      body: '若某一轮没有任何更新，说明所有距离都已稳定，可以提前退出（样例在第 3 轮就退出了）。反之，如果做完 n-1 轮后第 n 轮仍能松弛，说明存在负权环——沿环可以无限缩短距离，此时最短路无定义。',
    },
    {
      title: '易错点',
      body: '轮数是 n-1 而不是 n；松弛前必须保证 dist[u] 不是无穷，否则无穷加负数会“变小”，把不可达顶点误判为可达；用边表时不要漏掉任何一条边。',
    },
  ],
  oj: [],
  related: ['graph/dijkstra', 'graph/floyd', 'graph/topological-sort'],
  chapter: 'graph',
  status: 'ready',
});
