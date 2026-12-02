import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/floyd',
  title: 'Floyd 最短路',
  category: 'graph',
  subtitle: '三重循环逐个放开中转顶点，一次算出所有顶点对之间的最短距离。',
  difficulty: 3,
  tags: ['最短路', '动态规划', '多源'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（有向边 u→v 的权值）',
    presets: [
      { name: '5 顶点 7 条边（教材样例）', text: '5 7\n0 1 3\n0 2 8\n1 2 4\n1 3 1\n2 3 2\n3 4 3\n0 4 20' },
      { name: '4 顶点 4 条边（一条链）', text: '4 4\n0 1 1\n1 2 2\n2 3 3\n0 3 100' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    '0 3 7 4 7\n999 0 4 1 4\n999 999 0 2 5\n999 999 999 0 3\n999 999 999 999 0',
  complexity: {
    time: 'O(n³)，与边数无关',
    space: 'O(n²)：距离矩阵',
  },
  sections: [
    {
      title: '状态定义与转移',
      body: 'dist[i][j] 表示“只允许经过编号不超过 k 的顶点作为中转”时 i 到 j 的最短距离。第 k 轮枚举所有 (i,j)，比较“不经过 k”与“i 到 k、再从 k 到 j”两条路线，取较小者。k 从小到大滚完，矩阵里就是最终的最短距离。',
    },
    {
      title: '为什么 k 必须放在最外层',
      body: '转移方程依赖“上一轮（只放开前 k-1 个中转点）”的结果。如果把 k 放到内层，dist[i][k] 和 dist[k][j] 会在同一轮里被反复修改，等于允许任意次重复借道，语义就乱了。正确顺序是 k 在外、i 与 j 在内。',
    },
    {
      title: '适用场景与对比',
      body: 'Floyd 求的是所有顶点对的最短路，代码只有三重循环、允许负权（但不能有负权环），缺点是 O(n³)。Dijkstra 每次只求一个源点，但不允许负权；n 个源点各跑一次 Dijkstra 也是 O(n³)，常数更小但代码更长。',
    },
    {
      title: '易错点',
      body: '初始化时自己到自己必须为 0，否则中转会把自身距离算大；无边的格子要用足够大的哨兵值（本样例是 999），且两个哨兵相加不能溢出；有负权环时最短距离没有意义，需要额外判定。',
    },
  ],
  oj: [],
  related: ['graph/dijkstra', 'graph/bellman-ford', 'graph/adj-matrix'],
  chapter: 'graph',
  status: 'ready',
});
