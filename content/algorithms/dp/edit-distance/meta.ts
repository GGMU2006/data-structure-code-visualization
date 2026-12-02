import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/edit-distance',
  title: '编辑距离',
  category: 'dp',
  subtitle: '插入、删除、替换三种操作，把两个字符串的编辑代价填成一张表。',
  difficulty: 3,
  tags: ['DP', '双串', 'LeetCode 72'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行两个不含空格的字符串（长度 ≤ 50）',
    presets: [
      { name: 'horse / ros（3）', text: 'horse ros' },
      { name: 'kitten / sitting（3）', text: 'kitten sitting' },
      { name: 'abc / abc（0）', text: 'abc abc' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3',
  complexity: {
    time: 'O(n · m)',
    space: 'O(n · m)（可滚动数组优化到 O(m)）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i][j] 表示把 s1 的前 i 个字符变成 s2 的前 j 个字符所需的最少编辑操作数，操作只允许插入、删除、替换单个字符。用前缀定义状态，才能用“最后一个字符怎么处理”来拆分问题。',
    },
    {
      title: '转移方程',
      body: '若 s1[i-1] == s2[j-1]，最后一位已经对上，dp[i][j] = dp[i-1][j-1]。否则三种操作取最小再加 1：替换对应 dp[i-1][j-1]、删除对应 dp[i-1][j]、插入对应 dp[i][j-1]，即 dp[i][j] = min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1]) + 1。边界 dp[i][0] = i（全删）、dp[0][j] = j（全插）；填表顺序 i、j 都从小到大，答案在 dp[n][m]。',
    },
    {
      title: '易错点',
      body: 'dp 的大小要开 (n+1)×(m+1)，第 0 行第 0 列用来表示空串；三种操作的对应方向容易记混——删 s1 的字符是“从上”，插 s2 的字符是“从左”，替换是“从左上”；字符相同时不能也去取三种操作的最小值 +1，那样会多算；字符串下标比 dp 下标小 1。',
    },
  ],
  oj: [],
  related: ['dp/lcs', 'dp/coin-change', 'array-string/kmp'],
  chapter: 'dp',
  status: 'ready',
});
