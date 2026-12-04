import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/adj-list',
  title: '邻接表存储',
  category: 'graph',
  subtitle: '每个顶点挂一条弧结点链，只存真正存在的边，稀疏图省空间。',
  difficulty: 2,
  tags: ['图', '链表', '存储结构'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v w（顶点从 0 编号）',
    presets: [
      { name: '6 顶点 8 条边（教材样例）', text: '6 8\n0 1 2\n0 2 3\n1 3 4\n1 4 1\n2 4 5\n3 5 6\n4 5 2\n2 3 7' },
      { name: '5 顶点 4 条边（一条链）', text: '5 4\n0 1 7\n0 2 5\n1 3 2\n2 3 3' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    '0: (2,3) (1,2)\n1: (4,1) (3,4) (0,2)\n2: (3,7) (4,5) (0,3)\n3: (2,7) (5,6) (1,4)\n4: (5,2) (2,5) (1,1)\n5: (4,2) (3,6)',
  complexity: {
    time: '建表 O(m)，统计某顶点的邻接点 O(deg)',
    space: 'O(n + m)：n 个表头加 2m 个弧结点（无向图）',
  },
  sections: [
    {
      title: '存储思想',
      body: '顶点表是一个数组，每个元素存“第一条弧”的指针；弧结点里存邻接点的编号 to、权值 w 和指向下一条弧的 next。无向图的一条边要建两个弧结点，分别插进两个顶点的链表中，因此空间是 O(n + 2m)。',
    },
    {
      title: '为什么用头插法',
      body: '头插法只需改两根指针，插入是 O(1)，不用像尾插那样再维护尾指针。代价是链表顺序与输入顺序相反：本样例里顶点 0 先接 1 再接 2，输出时 2 就排在 1 前面。若要求邻接点按编号有序，可以改成有序插入。',
    },
    {
      title: '与邻接矩阵的取舍',
      body: '邻接表省空间，代价是判断“i 与 j 是否相邻”要遍历 i 的整条链，最坏 O(n)。图的遍历（BFS/DFS）通常用邻接表更快：访问一个顶点的所有邻居只需 O(deg) 而不是 O(n)。',
    },
    {
      title: '易错点',
      body: '弧结点必须用 malloc 逐个申请；表头数组要先全部置空；无向图别漏掉反向弧；输出遍历时用 cur 指针一路 next，不要用表头指针本身去走，否则会丢失链表入口。',
    },
  ],
  oj: [],
  related: ['graph/adj-matrix', 'graph/bfs', 'graph/dfs'],
  chapter: 'graph',
  binding: { kind: 'graph', representation: 'edgeList', variable: 'E', nFrom: 'input-first', directed: false, uField: 'u', vField: 'v', wField: 'w' },
  status: 'ready',
});
