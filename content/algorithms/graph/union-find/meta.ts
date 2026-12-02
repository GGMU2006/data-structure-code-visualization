import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/union-find',
  title: '并查集',
  category: 'graph',
  subtitle: '用一棵树表示一个集合，查根判断归属，挂根完成合并。',
  difficulty: 2,
  tags: ['并查集', '路径压缩', '集合'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（元素个数、合并次数），随后 m 行每行 a b（把 a 与 b 所在集合合并）',
    presets: [
      { name: '7 个元素 5 次合并（两个连通块）', text: '7 5\n0 1\n1 2\n2 3\n4 5\n5 6' },
      { name: '7 个元素 6 次合并（合成一个集合）', text: '7 6\n0 1\n2 3\n4 5\n0 2\n4 6\n0 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3 3 3 3 6 6 6\nsets = 2',
  complexity: {
    time: '近似 O(1)（路径压缩后单次操作摊还 α(n)）',
    space: 'O(n)：父数组',
  },
  sections: [
    {
      title: '数据结构',
      body: '用一个父数组 parent 表示森林：parent[i] 是 i 的父亲，根结点满足 parent[i] == i。一个集合就是一棵树，树根就是集合的代表元。判断两个元素是否同集合，只需比较它们的根是否相同。',
    },
    {
      title: '合并与路径压缩',
      body: '合并只需把一棵树的根挂到另一棵树的根下面，O(1)。但连续合并可能让树退化成一条链，查询变成 O(n)。路径压缩在 find 的路上顺手把结点直接挂到更高层（本样例挂到爷爷结点，即路径减半），树高被压到接近常数。',
    },
    {
      title: '样例过程',
      body: '前四次合并把 0→1→2→3 串成一条链，另外 4→5→6 串成一条。查询阶段 find(0) 一次就把 0、2 都挂到根 3 上，find(4) 把 4 挂到根 6 上。最终父数组是 [2,3,3,3,6,6,6]，根为 3 和 6，所以一共有 2 个集合。',
    },
    {
      title: '易错点',
      body: '合并时挂的必须是两个“根”，而不是两个元素本身；初始化必须让每个元素自成一个集合；只做路径压缩而不按秩合并也能接受，但同时用“按秩合并 + 路径压缩”才能达到理论最优。',
    },
  ],
  oj: [],
  related: ['graph/kruskal', 'graph/adj-list', 'graph/bfs'],
  chapter: 'graph',
  status: 'ready',
});
