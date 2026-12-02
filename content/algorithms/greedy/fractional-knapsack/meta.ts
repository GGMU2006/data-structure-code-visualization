import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/fractional-knapsack',
  title: '分数背包',
  category: 'greedy',
  subtitle: '按单位重量价值从高到低装，最后一件可以切开。',
  difficulty: 2,
  tags: ['贪心', '背包', '排序'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n 与容量 cap，接下来 n 行每行重量 w 价值 v',
    presets: [
      {
        name: '课堂样例（3 件 / 容量 50）',
        text: '3 50\n10 60\n20 100\n30 120',
      },
      {
        name: '2 件 / 容量 10',
        text: '2 10\n5 10\n5 20',
      },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '240.00',
  complexity: { time: 'O(n log n)（排序）', space: 'O(n)' },
  sections: [
    {
      title: '贪心策略',
      body: '排序键是单位重量价值 v/w，按从大到小排列。选择顺序：依次尝试当前性价比最高的物品——剩余容量够就整件装入，不够就把剩余容量全部给它并按比例折算价值。样例中三件物品的单位价值是 6、5、4，前两件整件装入后剩 20 容量，第三件只能拿 20/30，总价值 60 + 100 + 80 = 240.00。',
    },
    {
      title: '正确性：交换论证',
      body: '若最优解没有优先拿单位价值更高的物品，可以把低价值物品的一部分容量换成高价值物品，总价值不会下降，因此总存在一个按单位价值降序贪心的最优解。代码用 v[j]*w[j+1] 与 v[j+1]*w[j] 交叉相乘比较，避免除法带来的浮点误差。',
    },
    {
      title: '易错点',
      body: '分数背包可以切开物品，所以贪心正确；0/1 背包不允许切开，贪心就会出错，必须用动态规划。最后一件按比例折算时要先判断剩余容量是否小于整件重量。',
    },
  ],
  oj: ['lg-p2240'],
  related: ['dp/knapsack-01', 'greedy/coin-counterexample'],
  chapter: 'greedy',
  status: 'ready',
});
