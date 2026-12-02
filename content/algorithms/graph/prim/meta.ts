import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/prim',
  title: 'Prim 最小生成树',
  category: 'graph',
  subtitle: '从一棵只有一个顶点的树开始，每次贪心挑一条连接树内外的最小边。',
  difficulty: 3,
  tags: ['最小生成树', '贪心', '无向图'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（无向带权边，顶点从 0 编号）',
    presets: [
      { name: '6 顶点 10 条边（教材样例）', text: '6 10\n0 1 6\n0 2 1\n0 3 5\n1 2 5\n1 4 3\n2 3 5\n2 4 6\n2 5 4\n3 5 2\n4 5 6' },
      { name: '6 顶点 9 条边（另一张带权图）', text: '6 9\n0 1 1\n0 2 2\n1 2 3\n1 3 4\n2 3 5\n3 4 1\n4 5 2\n2 5 8\n3 5 7' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 - 2 : 1\n2 - 5 : 4\n5 - 3 : 2\n2 - 1 : 5\n1 - 4 : 3\ntotal = 15',
  complexity: {
    time: 'O(n²)（邻接矩阵 + 线性找最小值）',
    space: 'O(n)：dist、sel、from 三个数组',
  },
  sections: [
    {
      title: '贪心策略',
      body: '把顶点分成“已在树上”和“还没上树”两部分，dist[i] 记录 i 到当前树的最短边权。每一轮从没上树的顶点里挑 dist 最小的那个并入树中，用的边就是 (from[i], i)。这样每次并入的都是当前能选到的最便宜的边。',
    },
    {
      title: '为什么这样选不会错',
      body: '设当前树为 T，若最小生成树不含连接 T 与外界的最小边 e，把 e 加进去会形成一个圈，圈上必然还有另一条跨越 T 的边 e′，用 e 换掉 e′ 得到的树不会更重。所以“每次选最小跨边”一定可以扩充成某棵最小生成树。',
    },
    {
      title: '正确性依赖的前提',
      body: 'Prim 只适用于带权连通无向图。图不连通时只能得到一棵生成树，剩下的顶点 dist 一直是无穷，最终无法选满 n-1 条边；权重为负的边不影响 Prim 的正确性，但“无边”必须用无穷而不是 0 表示。',
    },
    {
      title: '易错点',
      body: '选点时要把已选顶点排除，否则会重复选同一个点；并入 k 之后只能用它去更新“还未上树”的顶点；无边要用无穷大而不是 0，否则 0 会被误当成最小边；n-1 条边选完就应停止。',
    },
  ],
  oj: [],
  related: ['graph/kruskal', 'graph/dijkstra', 'graph/adj-matrix'],
  chapter: 'graph',
  status: 'ready',
});
