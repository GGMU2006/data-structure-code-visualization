import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'graph/critical-path',
  title: '关键路径 AOE',
  category: 'graph',
  subtitle: '正推最早开始、逆推最迟开始，两者相等的活动决定整个工期。',
  difficulty: 3,
  tags: ['AOE', '拓扑', '关键路径'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n m（事件数、活动数），随后 m 行每行 u v w（活动从事件 u 指向 v，历时 w）',
    presets: [
      { name: '6 个事件 8 项活动（教材样例）', text: '6 8\n0 1 3\n0 2 2\n1 3 2\n1 4 3\n2 3 4\n2 5 3\n3 5 2\n4 5 1' },
      { name: '5 个事件 6 项活动（小网）', text: '5 6\n0 1 2\n0 2 3\n1 3 2\n2 3 1\n3 4 4\n2 4 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    've: 0 3 2 6 6 8\nvl: 0 4 2 6 7 8\ncritical: 0-2 2-3 3-5\nduration = 8',
  complexity: {
    time: 'O(n·m)（按边表扫描；邻接表实现为 O(n + m)）',
    space: 'O(n + m)：ve、vl、入度、拓扑序列',
  },
  sections: [
    {
      title: '四个量的含义',
      body: 've[j] 是事件 j 的最早发生时间，由所有前驱正推取最大；vl[j] 是在不拖延总工期的前提下事件 j 最迟必须发生的时间，由后继逆推取最小。对活动 a=(u,v) 来说，最早开始 e = ve[u]，最迟开始 l = vl[v] - w，e == l 的活动就是关键活动。',
    },
    {
      title: '为什么关键活动不能拖延',
      body: 've[u] 已经是 u 最早能发生的时刻，vl[v]-w 是“再晚就赶不上 v 的最迟时间”的界限。两者相等意味着这个活动的机动时间为 0，它晚一天整个工程就晚一天。所有关键活动首尾相连构成关键路径，其长度就是总工期。',
    },
    {
      title: '拓扑序是计算前提',
      body: '正推需要保证计算 ve[v] 时所有前驱的 ve 都已就绪，逆推则相反。因此先用拓扑排序得到序列，正推按拓扑序、逆推按逆拓扑序进行。若拓扑排序得到的顶点数不足 n，说明 AOE 网中有环，关键路径根本不存在。',
    },
    {
      title: '易错点',
      body: 'vl 的初值要全部设成工期而不是 0；逆推公式是 vl[u] = min(vl[v] - w)，减号不能写成加号；判断关键活动要用 e == l，而不是比较 ve 与 vl 两个事件本身；一个 AOE 网可能有多条关键路径。',
    },
  ],
  oj: [],
  related: ['graph/topological-sort', 'graph/dijkstra', 'graph/prim'],
  chapter: 'graph',
  status: 'ready',
});
