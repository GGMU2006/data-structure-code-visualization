import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/gas-station',
  title: '加油站',
  category: 'greedy',
  subtitle: '累计油量一旦为负就换起点，最后用总油量判断有解。',
  difficulty: 2,
  tags: ['贪心', '前缀和', 'LeetCode 134'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n；第二行 n 个 gas[i]；第三行 n 个 cost[i]',
    presets: [
      { name: '可以绕行一圈（5 站）', text: '5\n1 2 3 4 5\n3 4 5 1 2' },
      { name: '总油量不足（3 站）', text: '3\n2 3 4\n3 4 3' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3',
  complexity: { time: 'O(n)', space: 'O(1)' },
  sections: [
    {
      title: '贪心策略',
      body: '把第 i 站的净收益记作 gas[i] - cost[i]。从某个起点 start 出发，如果走到第 i 站时累计油量 tank 变成负数，那么 start 到 i 之间的任何一站都不能作为起点（它们只会让到 i 的油量更少），于是把起点直接改成 i+1、把 tank 清零继续。扫描结束后用 total 判断全局是否有解，无解输出 -1。',
    },
    {
      title: '正确性',
      body: '若 total >= 0，题目保证存在唯一解。贪心跳过的区间都不可能成为起点，而剩下的候选起点 start 经过完整一圈的累计油量非负，所以它就是答案。样例净收益为 -2、-2、-2、3、3，前三个起点依次被否定，最终起点是下标 3。',
    },
    {
      title: '易错点',
      body: '换起点后 tank 必须清零；判断无解要用总净收益而不是最后的 tank；起点是 0 基下标，输出时不要加 1。',
    },
  ],
  oj: ['lc-134'],
  related: ['greedy/jump-game', 'greedy/candy'],
  chapter: 'greedy',
  status: 'ready',
});
