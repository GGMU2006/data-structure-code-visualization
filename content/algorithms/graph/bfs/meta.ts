import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/bfs',
  title: '广度优先搜索 BFS',
  category: 'graph',
  subtitle: '从起点一层层向外扩散，用队列保证先发现的顶点先被访问。',
  difficulty: 2,
  tags: ['图', '队列', '遍历'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v（一条无向边，顶点从 0 编号）',
    presets: [
      { name: '6 顶点 7 条边（教材样例）', text: '6 7\n0 1\n0 2\n1 3\n2 3\n3 4\n4 5\n2 5' },
      { name: '6 顶点 6 条边（逐层扩散）', text: '6 6\n0 3\n0 4\n3 1\n4 2\n1 5\n2 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 1 2 3 5 4',
  complexity: {
    time: '邻接矩阵 O(n²)，邻接表 O(n + m)',
    space: 'O(n)：visited 数组与队列',
  },
  sections: [
    {
      title: '算法思想',
      body: '从起点 s 出发，先访问 s 的所有邻居，再访问这些邻居的邻居，像水波一样一层层扩散。队列是核心：顶点一被发现就入队，出队时才真正访问，这样保证访问顺序按“距起点的边数”递增。',
    },
    {
      title: '为什么进队时就置 visited',
      body: '同一个顶点可能被多个顶点同时发现，如果把置 visited 的动作推迟到出队，它就会被重复入队，队列膨胀甚至死循环。正确做法是“入队即标记”，出队只负责访问和扩展。',
    },
    {
      title: '复杂度分析',
      body: '用邻接矩阵时，每个顶点出队后都要扫一整行 n 个格子，总代价 O(n²)；用邻接表时只扫自己的邻接点，总代价 O(n + m)。每个顶点至多入队一次，所以两种写法的空间都是 O(n)。',
    },
    {
      title: '易错点',
      body: '队列用 front / rear 两个下标，队空条件是 front == rear；visited 必须在入队时置 1；非连通图要对每个未访问顶点各调用一次 BFS 才能遍历全图。',
    },
  ],
  oj: [],
  related: ['graph/dfs', 'graph/adj-matrix', 'graph/topological-sort'],
  chapter: 'graph',
  status: 'ready',
});
