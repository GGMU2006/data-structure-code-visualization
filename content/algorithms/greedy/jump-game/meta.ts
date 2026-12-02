import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/jump-game',
  title: '跳跃游戏',
  category: 'greedy',
  subtitle: '维护最远可达下标，走到断层就说明到不了终点。',
  difficulty: 2,
  tags: ['贪心', '可达性', 'LeetCode 55'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个格子的跳跃力',
    presets: [
      { name: '可以到达（5 格）', text: '5\n2 3 1 1 4' },
      { name: '被 0 卡住（5 格）', text: '5\n3 2 1 0 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '1 4',
  complexity: { time: 'O(n)', space: 'O(1)' },
  sections: [
    {
      title: '贪心策略',
      body: '反复维护“目前能到达的最远下标” farthest：站在第 i 格时，如果 i > farthest，说明连这一格都到不了，后面更不可能，直接失败；否则用 i + a[i] 更新 farthest。这相当于把能跳到的区间看成一个不断向右扩张的覆盖段，不需要真的枚举每条跳跃路线。',
    },
    {
      title: '正确性',
      body: '若最远可达为 farthest，则 0..farthest 中的每一格都可达（前面的跳跃可以逐格落脚），因此扫描到 i <= farthest 时用它更新是安全的；一旦 i 超过 farthest，[0, i-1] 的任意起跳都无法跨越，失败结论正确。',
    },
    {
      title: '易错点',
      body: '不要写成“只在 a[i] 非零时更新”，farthest 要取历史最大值；循环到 n 结束前可以提前判断 farthest >= n-1 并结束，否则最后一步可能把 farthest 更新得超过终点的下标。',
    },
  ],
  oj: ['lc-55'],
  related: ['greedy/activity-select', 'greedy/gas-station'],
  chapter: 'greedy',
  status: 'ready',
});
