import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/activity-select',
  title: '活动选择（线段覆盖）',
  category: 'greedy',
  subtitle: '按结束时间从早到晚挑，不重叠的活动最多。',
  difficulty: 1,
  tags: ['贪心', '区间调度', '排序'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，接下来 n 行每行一个活动 l r（开始、结束）',
    presets: [
      {
        name: '教材样例（8 个活动）',
        text: '8\n1 4\n3 5\n0 6\n5 7\n3 9\n5 9\n6 10\n8 11',
      },
      {
        name: '首尾相接（4 个活动）',
        text: '4\n1 2\n2 3\n3 4\n1 4',
      },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3\n1 4 8',
  complexity: { time: 'O(n log n)（排序占主导，扫描 O(n)）', space: 'O(n)' },
  sections: [
    {
      title: '贪心策略',
      body: '排序键选“结束时间 r”而不是开始时间：结束越早，剩余可用时间段越长。按 r 升序依次考察，只要当前区间的开始时间不早于上一个选中区间的结束时间（l >= lastEnd），就选它并把 lastEnd 更新为它的 r。代码里用冒泡把区间按 r 排好序，再扫描一遍，选中的区间会被时间轴高亮成绿色。',
    },
    {
      title: '正确性：交换论证',
      body: '设最优解第一个区间是 O、贪心选的是 G（结束最早）。因为 G.r <= O.r，把 O 换成 G 不会与最优解中第二个区间冲突，所以存在一个同样大的最优解以 G 开头；对剩余时间段归纳即可。首尾相接的样例里 [1,2]、[2,3]、[3,4] 能全部选中，说明端点相等不冲突。',
    },
    {
      title: '易错点',
      body: '若按开始时间排序会过早占住长区间（如 [0,6] 挡住后面三个活动）。比较条件写 l >= lastEnd 而不是 l > lastEnd，取决于题目约定“端点重合算不算冲突”，本题约定不冲突。',
    },
  ],
  oj: ['lg-p1803'],
  related: ['greedy/min-arrows', 'greedy/jump-game'],
  chapter: 'greedy',
  status: 'ready',
});
