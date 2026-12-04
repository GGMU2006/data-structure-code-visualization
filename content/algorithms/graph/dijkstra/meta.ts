import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/dijkstra',
  title: 'Dijkstra 最短路',
  category: 'graph',
  subtitle: '每轮选出距离最小的未定稿顶点，再用它去松弛所有出边。',
  difficulty: 3,
  tags: ['最短路', '贪心', '单源'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（有向边 u→v 的权值，源点为 0 号顶点）',
    presets: [
      { name: '6 顶点 9 条边（教材样例）', text: '6 9\n0 1 2\n0 2 4\n1 2 1\n1 3 7\n2 3 3\n2 4 6\n3 4 2\n3 5 1\n4 5 3' },
      { name: '6 顶点 8 条边（绕路与直连）', text: '6 8\n0 1 1\n1 2 2\n2 3 3\n3 4 4\n4 5 5\n0 5 20\n0 2 5\n2 4 8' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 2 3 6 8 7',
  complexity: {
    time: 'O(n²)（邻接矩阵 + 线性找最小）；堆优化可到 O(m log n)',
    space: 'O(n)：dist、path、done 三个数组',
  },
  sections: [
    {
      title: '算法思想',
      body: 'dist[i] 表示源点到 i 的当前最短距离。每一轮从未定稿的顶点里选出 dist 最小的 k，把 k 标记为定稿，然后检查 k 的每条出边：(k,j) 做中转能否让 dist[j] 更小，能就更新。重复 n 轮，所有顶点的最短距离都确定。',
    },
    {
      title: '为什么选出的最小值可以直接定稿',
      body: '所有边权非负时，任何一条从源点绕到 k 的路径都不会比当前 dist[k] 更短：绕路只会让距离变大。所以 dist[k] 已经是最终答案，之后不可能被其他顶点松弛得更小——这条性质一旦不成立（出现负权边），算法就失效。',
    },
    {
      title: 'path 数组与路径还原',
      body: 'path[j] 记录“让 dist[j] 变小的那个中转顶点”。算完后从终点出发沿 path 一路回退到源点，把经过的顶点倒过来就是最短路径。样例中 path[5] 由顶点 3 设置，path[3] 由顶点 2 设置，path[2] 由顶点 1 设置，所以 0→5 的最短路是 0→1→2→3→5，长度为 7。',
    },
    {
      title: '易错点',
      body: '距离数组要初始化为无穷、源点初始化为 0；选最小值的循环必须排除已定稿的顶点；松弛条件要用“小于”而不是“小于等于”，否则前驱会被反复改写；本算法不能处理负权边，负权要用 Bellman-Ford。',
    },
  ],
  oj: [],
  related: ['graph/floyd', 'graph/bellman-ford', 'graph/prim'],
  chapter: 'graph',
  binding: { kind: 'graph', representation: 'matrix', variable: 'G', nFrom: 'input-first', directed: true, noEdge: 0 },
  status: 'ready',
});
