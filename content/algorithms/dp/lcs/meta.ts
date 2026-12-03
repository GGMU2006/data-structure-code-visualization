import source from './main.cpp?raw';
import vectorSource from './main-vector.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'dp/lcs',
  title: '最长公共子序列',
  category: 'dp',
  subtitle: '两个前缀的末尾相同就同时缩短并 +1，不同则舍弃一边取较大。',
  difficulty: 2,
  tags: ['DP', '双串', 'LeetCode 1143'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  variants: [
    { id: 'vector', label: 'vector 写法', entry: 'main-vector.cpp', files: { 'main-vector.cpp': vectorSource }, expectedOutput: '4' },
  ],
  input: {
    label: '输入格式：一行两个不含空格的字符串（长度 ≤ 50）',
    presets: [
      { name: 'ABCBDA / BDCABA（4）', text: 'ABCBDA BDCABA' },
      { name: 'ABCDE / ACE（3）', text: 'ABCDE ACE' },
      { name: 'ABC / ABC（3）', text: 'ABC ABC' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4',
  complexity: {
    time: 'O(n · m)',
    space: 'O(n · m)（可滚动数组优化到 O(min(n, m))）',
  },
  sections: [
    {
      title: '状态定义',
      body: 'dp[i][j] 表示字符串 s1 的前 i 个字符与 s2 的前 j 个字符的最长公共子序列长度。用“前 i 个字符”而不是“以第 i 个字符结尾”，是因为子序列可以跳过任意字符，只有前缀才能完整描述子问题。',
    },
    {
      title: '转移方程',
      body: '若 s1[i-1] == s2[j-1]，这个字符一定可以放进答案，dp[i][j] = dp[i-1][j-1] + 1；否则 dp[i][j] = max(dp[i-1][j], dp[i][j-1])。填表顺序：i 从 1 到 n、j 从 1 到 m，按行从左到右，保证左、上、左上三格都已算好。边界第 0 行与第 0 列全为 0，答案在 dp[n][m]。',
    },
    {
      title: '易错点',
      body: '字符比较用的是 s1[i-1] 与 s2[j-1]，dp 下标比字符串下标多 1，写成 s1[i] 会错位；两字符不同时只需比较左、上两格，不需要再看左上；dp 数组要开 n+1 行 m+1 列；如果要输出具体子序列，需要用 pre 数组回溯。',
    },
  ],
  oj: [],
  related: ['dp/edit-distance', 'dp/lis', 'array-string/kmp'],
  chapter: 'dp',
  status: 'ready',
});
