import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/candy',
  title: '分发糖果',
  category: 'greedy',
  subtitle: '左右各扫一遍，每个孩子取两次规则中的较大值。',
  difficulty: 3,
  tags: ['贪心', '两次扫描', 'LeetCode 135'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个孩子的评分',
    presets: [
      { name: '评分 1 0 2', text: '3\n1 0 2' },
      { name: '评分 1 2 2', text: '3\n1 2 2' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '5\n2 1 2',
  complexity: { time: 'O(n)', space: 'O(n)' },
  sections: [
    {
      title: '贪心策略',
      body: '先给每个孩子 1 颗糖。第一遍从左往右看“右规则”：若 rating[i] > rating[i-1]，则 candy[i] = candy[i-1] + 1。第二遍从右往左看“左规则”：若 rating[i] > rating[i+1] 且 candy[i] <= candy[i+1]，则 candy[i] = candy[i+1] + 1。同一个孩子被两条规则同时约束时取较大值，两遍扫描正好完成这件事。',
    },
    {
      title: '正确性',
      body: '每条相邻约束给出一个下界，最少糖果数就是所有下界的最大值。第一遍保证所有“左 < 右”的约束，第二遍只增不减，保证所有“左 > 右”的约束且不会破坏第一遍的结果，因此最终数组满足全部约束且总和最小。',
    },
    {
      title: '易错点',
      body: '只扫一遍无法同时处理“评分下降”的链，例如 1 0 2 中第一个孩子需要 2 颗糖；第二遍的补糖条件必须写 candy[i] <= candy[i+1]，相等时也要补，否则会漏掉约束。',
    },
  ],
  oj: ['lc-135'],
  related: ['greedy/jump-game', 'greedy/gas-station'],
  chapter: 'greedy',
  status: 'ready',
});
