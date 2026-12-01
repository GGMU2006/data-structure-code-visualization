import source from './main.c?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/dfs',
  title: '深度优先搜索 DFS',
  category: 'graph',
  subtitle: '一条路走到底，走不通再回溯，递归调用栈就是搜索路径。',
  difficulty: 2,
  tags: ['图', '递归', '遍历'],
  entry: 'main.c',
  files: { 'main.c': source },
  input: {
    label: '输入格式：第一行 n m（顶点数、边数），随后 m 行每行 u v（一条无向边，顶点从 0 编号）',
    presets: [
      { name: '5 顶点 5 条边（教材样例）', text: '5 5\n0 1\n1 3\n3 4\n0 2\n2 4' },
      { name: '6 顶点 6 条边（一棵树）', text: '6 6\n0 1\n0 2\n1 3\n1 4\n2 5\n3 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 1 3 4 2',
  complexity: {
    time: '邻接矩阵 O(n²)，邻接表 O(n + m)',
    space: 'O(n)：visited 数组与递归栈深度',
  },
  sections: [
    {
      title: '算法思想',
      body: '访问 u 并打上标记，然后按编号从小到大找 u 的邻居：只要发现未访问的邻居 v，就立刻递归进入 v，把 v 的整条分支走完再回来。所有邻居都试过之后函数返回，这就是“回溯”。',
    },
    {
      title: '递归栈即搜索路径',
      body: 'dfs(0) 里调用 dfs(1)，dfs(1) 里又调用 dfs(3)，调用栈自底向上恰好是当前搜索路径 0→1→3。某层返回时栈顶弹出，等价于“退回上一个顶点换条路走”，这正是回溯的本质。',
    },
    {
      title: 'DFS 与 BFS 的区别',
      body: '两者都用 visited 保证每个顶点只访问一次，区别在“待访问顶点”的组织方式：BFS 用队列（先进先出，按层扩散），DFS 用递归/栈（后进先出，一条路走到底）。同一张图的遍历序列通常不同。',
    },
    {
      title: '易错点',
      body: 'visited 必须在进入函数的第一时间置 1，不能等循环结束；忘记判断 visited 会在有环图上无限递归；非连通图需要在 main 里对每个未访问顶点调用一次 dfs，否则漏掉分支。',
    },
  ],
  oj: [],
  related: ['graph/bfs', 'graph/topological-sort', 'graph/adj-list'],
  chapter: 'graph',
  status: 'ready',
});
