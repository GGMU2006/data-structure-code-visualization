import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'advanced/binary-answer',
  title: '二分答案-爱吃香蕉的珂珂',
  category: 'advanced',
  subtitle: '对速度二分：判定函数单调，找最小的可行速度。',
  difficulty: 3,
  tags: ['二分答案', '单调性', 'LeetCode 875'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n 与限时 h，第二行 n 堆香蕉的数量',
    presets: [
      { name: '4 堆 / 8 小时', text: '4 8\n3 6 7 11' },
      { name: '5 堆 / 5 小时', text: '5 5\n30 11 23 4 20' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4',
  complexity: { time: 'O(n log maxPile)', space: 'O(1)' },
  sections: [
    {
      title: '二分答案的判定函数',
      body: '猜一个速度 k，计算吃完所有香蕉所需小时数：第 i 堆需要 ceil(pile[i] / k) = (pile[i] + k - 1) / k 小时，总耗时 hours <= h 就说明 k 可行。k 越大 hours 越小，这个“可行”判定关于 k 单调，因此可以在 [1, maxPile] 上二分最小的可行 k。',
    },
    {
      title: '二分写法',
      body: '用闭区间 [lo, hi]：mid 可行时记录 ans = mid 并令 hi = mid - 1（继续找更小的），不可行时令 lo = mid + 1。样例 3 6 7 11、h = 8：mid=6 需要 6 小时可行，mid=3 需要 10 小时不可行，mid=4 恰好 8 小时可行，最终答案是 4。',
    },
    {
      title: '易错点',
      body: 'mid 不能取 0（会除零）；向上取整要用 (pile[i] + mid - 1) / mid，直接整除会低估耗时；答案上界取最大堆即可，因为速度等于最大堆时每堆只需 1 小时。',
    },
  ],
  oj: ['lc-875'],
  related: ['search/binary-search', 'greedy/jump-game'],
  status: 'ready',
});
