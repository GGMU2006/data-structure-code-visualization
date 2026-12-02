import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/euler-circuit',
  title: 'Hierholzer 欧拉回路',
  category: 'graph',
  subtitle: '一路走到死路再退回拼接，栈弹出顺序倒过来就是欧拉回路或路径。',
  difficulty: 3,
  tags: ['欧拉路', 'Hierholzer', '栈'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label:
      '输入格式：第一行 n m（顶点数、无向边数），随后 m 行每行 u v（一条无向边，顶点从 0 编号，两点间允许重边）',
    presets: [
      {
        name: '7 顶点 8 条边（欧拉回路，含死路回退）',
        text: '7 8\n0 1\n1 2\n2 3\n3 4\n4 0\n1 5\n5 6\n6 1',
      },
      {
        name: '7 顶点 8 条边（恰好两个奇度点，欧拉路径）',
        text: '7 8\n0 1\n0 2\n2 3\n3 4\n4 0\n0 5\n5 6\n6 0',
      },
      {
        name: '7 顶点 3 条边（奇度点过多，无解）',
        text: '7 3\n0 1\n2 3\n4 5',
      },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '0 1 5 6 1 2 3 4 0',
  complexity: {
    time: '每条边最多入栈一次、出栈一次，每次在边表里找边 O(m)，合计 O(m² + n)',
    space: 'O(n + m)：边表、used 标记、栈与路径数组',
  },
  sections: [
    {
      title: '算法思想',
      body: '无向图能一笔画的条件是：所有顶点度数为偶（欧拉回路），或恰好两个顶点度数为奇（欧拉路径，必须从奇度点出发），并且所有边在同一个连通块里。Hierholzer 从起点开始，反复挑一条还没走过的相邻边走过去并标记；走到没有未用边时，把当前顶点弹出、记入路径，再退回栈中上一个还有边的顶点继续。',
    },
    {
      title: '为什么弹出顺序要倒过来',
      body: '栈里保存的是当前这条不断深入的行走路径；某个顶点被弹出，说明它已经无路可走，它属于“最早结束”的一段。先结束的片段在真正的欧拉路里应该排在更后面，因此把弹出顺序记录下来，最后整体倒序输出，就能把各段正确拼接起来。默认样例中 0→1→2→3→4→0 先绕一圈回到 0，0 被弹出，随后退回 1 继续走 1→5→6→1，正是这种拼接。',
    },
    {
      title: '连通性怎么兜底',
      body: '奇度判定只保证“度数上可能”，不保证图连通。代码在走完后检查路径长度是否等于 m+1：欧拉路必须恰好经过每条边一次，如果只消费了一部分边，说明还有边留在别的连通块里，直接输出无解提示。这样不必单独写一次 DFS 判连通。',
    },
    {
      title: '易错点',
      body: '奇度点个数不是 0 也不是 2 时要立刻输出提示；欧拉路径的起点必须选奇度点，选偶度点会走不完；无向边的 used 标记只需一份，走过一次就够；输出前记得倒序，否则得到的是反着的路径；默认样例里顶点 1 同时连着 0、2、5、6，扫描边表时注意别漏边。',
    },
  ],
  oj: [],
  related: ['graph/dfs', 'graph/adj-matrix', 'graph/topological-sort'],
  chapter: 'graph',
  status: 'ready',
});
