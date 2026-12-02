import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/topological-sort',
  title: '拓扑排序',
  category: 'graph',
  subtitle: '反复摘掉入度为 0 的顶点，得到的线性序列满足所有前驱都在前。',
  difficulty: 2,
  tags: ['有向图', '入度', 'AOV'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、活动数），随后 m 行每行 u v（有向边 u→v，顶点从 0 编号）',
    presets: [
      { name: '6 顶点 7 条有向边（教材样例）', text: '6 7\n0 1\n0 2\n1 3\n2 3\n3 4\n2 5\n4 5' },
      { name: '6 顶点 6 条有向边（两条路汇合）', text: '6 6\n0 1\n1 2\n2 3\n0 4\n4 3\n3 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 2 1 3 4 5',
  complexity: {
    time: 'O(n²)（邻接矩阵扫描）；邻接表实现为 O(n + m)',
    space: 'O(n)：入度数组与栈',
  },
  sections: [
    {
      title: '算法思想',
      body: '入度为 0 的顶点没有任何前驱，可以立刻排进结果序列；输出它之后，把它指向的边全部删掉（后继入度减 1），于是又可能出现新的入度 0 顶点。反复这个过程直到所有顶点都输出，或者剩下的顶点都有前驱。',
    },
    {
      title: '为什么用栈或队列都可以',
      body: '只要容器里存的都是“当前入度为 0”的顶点，用栈（后进先出）还是队列（先进先出）都能得到一个合法拓扑序列，区别只是同一层顶点之间的相对顺序。因此拓扑序列一般不唯一，除非图本身给每层都定死了顺序。',
    },
    {
      title: '有环的判定',
      body: '如果输出结束后还有顶点没被输出，说明这些顶点的入度永远减不到 0，它们互相等待，图中必定存在有向环。因此“输出顶点数是否等于 n”就是判环条件，AOV 网有环则工程不可行。',
    },
    {
      title: '易错点',
      body: '入度数组要在建图时同步累加；每输出一个顶点，只能把它的出边对应的后继入度减 1；判断“入度变成 0”要用减完后的值，而不是减之前。',
    },
  ],
  oj: [],
  related: ['graph/dfs', 'graph/bfs', 'graph/critical-path'],
  chapter: 'graph',
  status: 'ready',
});
