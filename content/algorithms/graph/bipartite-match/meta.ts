import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/bipartite-match',
  title: '二分图最大匹配（匈牙利）',
  category: 'graph',
  subtitle: '依次给每个左点找右点，被占了就递归请旧搭档让位，直到配不上为止。',
  difficulty: 3,
  tags: ['二分图', '最大匹配', '增广路'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label:
      '输入格式：第一行 n m e（左部点数、右部点数、可匹配边数），随后 e 行每行 u v（左点 u 与右点 v 相连，左右都从 0 编号）',
    presets: [
      {
        name: '4 左 3 右 7 条边（连续换人，L3 配不上）',
        text: '4 3 7\n0 0\n0 1\n1 0\n1 2\n2 1\n2 2\n3 1',
      },
      {
        name: '4 左 3 右 7 条边（先占后换的另一种顺序）',
        text: '4 3 7\n0 0\n0 2\n1 0\n1 1\n2 1\n2 2\n3 0',
      },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'match = 3\nL0 - R0\nL1 - R2\nL2 - R1',
  complexity: {
    time: '邻接矩阵下每个左点一次 DFS，最坏 O(n²m)；邻接表实现为 O(n·e)',
    space: 'O(nm)：邻接矩阵；匹配数组与访问标记为 O(n + m)',
  },
  sections: [
    {
      title: '算法思想',
      body: '按编号依次处理每个左点 u，调用 dfs(u) 在它的邻边里找一个右点 v：若 v 还空闲，直接配对；若 v 已被 matchR[v] 占用，就递归调用 dfs(matchR[v])，请旧搭档另找右点。只有旧搭档成功让位后，u 才能接手 v。每次 dfs(u) 成功，匹配数加 1。',
    },
    {
      title: '增广与回退',
      body: '递归寻找的过程在图上是一条“未匹配边、匹配边、未匹配边……”交替出现的增广路：从 u 出发走一条未匹配边到 v，再沿 v 的匹配边退回旧搭档，继续找下一条未匹配边。只要增广路最终落在空闲右点，把路上的匹配关系整体翻转，匹配数就会加一；翻转由递归返回时逐层写 matchR[v] = u 完成。找不到空闲右点则整条链失败，匹配关系不变。',
    },
    {
      title: '为什么这样能得到最大匹配',
      body: 'Berge 定理指出：匹配不是最大的，当且仅当还存在增广路。算法对每个左点穷举了所有可能的交替路径，并用 vis 保证同一个右点在一轮里只走一次；若 dfs(u) 失败，说明在当前匹配下不存在以 u 为起点的增广路。每次成功都让匹配数严格加一，失败则不改动已有匹配，因此结束时不存在任何增广路，匹配最大。',
    },
    {
      title: '易错点',
      body: 'vis 必须按“每个左点”清空一次，而不是每次递归清空，否则同一条增广链会绕圈；递归失败时不能提前写 matchL 或 matchR，否则会破坏已有匹配；matchL[u] 要在递归成功返回后再赋值；输出时 matchL[i] 为 -1 说明该左点没有配上。',
    },
  ],
  oj: [],
  related: ['graph/max-flow', 'graph/dfs', 'graph/adj-matrix'],
  chapter: 'graph',
  status: 'ready',
});
