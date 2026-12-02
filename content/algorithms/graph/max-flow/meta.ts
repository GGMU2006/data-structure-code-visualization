import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/max-flow',
  title: 'Edmonds-Karp 最大流',
  category: 'graph',
  subtitle: 'BFS 每次找一条边数最少的增广路，沿残量网络推流直到走不通。',
  difficulty: 3,
  tags: ['最大流', 'BFS', '残量网络'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label:
      '输入格式：第一行 n m s t（顶点数、有向边数、源点、汇点），随后 m 行每行 u v cap（有向边 u→v 的容量，顶点从 0 编号）',
    presets: [
      {
        name: '6 顶点 10 条边（经典网络，最大流 23）',
        text: '6 10 0 5\n0 1 16\n0 2 13\n1 2 10\n2 1 4\n1 3 12\n3 2 9\n2 4 14\n4 3 7\n3 5 20\n4 5 4',
      },
      {
        name: '6 顶点 7 条边（需要走反向边反悔）',
        text: '6 7 0 5\n0 1 1\n0 2 1\n1 3 1\n1 4 1\n2 3 1\n3 5 1\n4 5 1',
      },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'augment 12\naugment 4\naugment 7\nmaxflow = 23',
  complexity: {
    time: 'BFS 一次 O(n²)（邻接矩阵），最多 O(nm) 次增广，最坏 O(n³m)；教学规模下远小于上限',
    space: 'O(n²)：容量矩阵与流量矩阵；另有 O(n) 的队列、前驱与访问数组',
  },
  sections: [
    {
      title: '算法思想',
      body: 'cap[u][v] 记录残量：还能从 u 往 v 推多少流。每一轮从源点 s 做 BFS，只走残量大于 0 的边，第一次到达汇点 t 时 pre 数组就给出了一条边数最少的增广路。沿路回溯求出最小残量 add，再把路径上每条边的正向残量减 add、反向残量加 add，累计流量加 add。直到 BFS 到不了 t 为止。',
    },
    {
      title: '为什么必须保留反向边',
      body: '推流时若只改正向容量，之前的选择就再也改不回来。给每条边维护反向残量，等价于允许后来者“退掉”先前推过去的流量。第二组预设就是例子：先推 0→1→3→5，之后 3 的入边被占，BFS 会走 0→2→3→1→4→5，其中 3→1 正是第一次 1→3 的反向边，把旧的配对退回来，最终流量达到 2。',
    },
    {
      title: '为什么停下来的流就是最大流',
      body: '如果残量网络里还有 s 到 t 的路径，沿它推流一定能让总流量变大，所以算法不会提前停。反过来，当 t 不可达时，把 BFS 能到达的顶点集记为 S，其余记为 T：所有从 S 跨到 T 的边都已满流，从 T 回到 S 的边流量为 0，于是当前流量等于割 (S,T) 的容量。由最大流最小割定理，它已达到上界。',
    },
    {
      title: '易错点',
      body: '每轮 BFS 前必须把 vis 和 pre 清空；重边要在建图时把容量累加而不是覆盖；更新时要同时改正向与反向残量，只改一边会得到错误结果；flow 矩阵记录的是净流量，反向格子可能出现负数，这是“可退回量”的正常表示。',
    },
  ],
  oj: [],
  related: ['graph/bfs', 'graph/bipartite-match', 'graph/adj-matrix'],
  chapter: 'graph',
  status: 'ready',
});
