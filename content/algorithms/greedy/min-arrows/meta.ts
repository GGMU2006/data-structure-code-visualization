import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/min-arrows',
  title: '用最少箭数引爆气球',
  category: 'greedy',
  subtitle: '按右端点排序，每支箭都射在当前最靠左的右端点上。',
  difficulty: 2,
  tags: ['贪心', '区间', '排序'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，接下来 n 行每行一个气球区间 l r',
    presets: [
      {
        name: '交错气球（4 个）',
        text: '4\n10 16\n2 8\n1 6\n7 12',
      },
      {
        name: '首尾相接（2 个）',
        text: '2\n1 2\n2 3',
      },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '2\n6 12',
  complexity: { time: 'O(n log n)（排序），扫描 O(n²) 仅用于演示标记', space: 'O(n)' },
  sections: [
    {
      title: '贪心策略',
      body: '排序键是气球的右端点 r，按 r 升序排列后依次扫描：遇到第一支还没被射爆的气球，就把箭固定在它的右端点 x = r。这样一支箭能照顾到后面所有满足 l <= x <= r 的气球，而把箭放在右端点是对“引爆后面的气球”最有利的位置。代码用内层循环逐个标记被这支箭射爆的气球，面板里绿色区间就是已引爆的气球。',
    },
    {
      title: '正确性：交换论证',
      body: '最优解的第一支箭一定可以平移到最靠左的右端点而不减少它引爆的气球数，因此存在以该点为第一支箭的最优解；删掉这支箭引爆的气球后，剩下的问题完全同构，归纳即得贪心最优。',
    },
    {
      title: '易错点',
      body: '排序键写开始时间会多射箭；区间端点相接（如 [1,2] 与 [2,3]）时一支箭在 x = 2 就能同时引爆两者，所以判断要用 <= 而不是 <。',
    },
  ],
  oj: ['lc-452'],
  related: ['greedy/activity-select', 'greedy/jump-game'],
  chapter: 'greedy',
  status: 'ready',
});
