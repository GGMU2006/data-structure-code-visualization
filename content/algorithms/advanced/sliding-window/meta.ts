import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'advanced/sliding-window',
  title: '滑动窗口-无重复最长子串',
  category: 'advanced',
  subtitle: '右指针扩张、左指针跳过重复，窗口始终无重复字符。',
  difficulty: 2,
  tags: ['滑动窗口', '哈希', 'LeetCode 3'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行不含空格的小写字符串（长度 <= 10）',
    presets: [
      { name: 'abcabcbb', text: 'abcabcbb' },
      { name: 'pwwkew', text: 'pwwkew' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3\nabc',
  complexity: { time: 'O(n)', space: 'O(字符集大小)' },
  sections: [
    {
      title: '窗口与状态',
      body: '窗口用左右指针 [l, r] 表示，始终维持“窗口内字符不重复”。last[c] 记录字符 c 上一次出现的位置：右指针 r 每次右移并把 s[r] 纳入窗口，如果 last[c] >= l，说明字符 c 在窗口内重复，把 l 直接跳到 last[c] + 1（不需要一格一格挪）。窗口长度就是 r - l + 1，随时更新最优值。',
    },
    {
      title: '正确性',
      body: '对每个右端点 r，l 是使 [l, r] 无重复的最小左边界：任何更小的左边界都会包含重复字符。因此以 r 结尾的最长无重复子串就是 [l, r]，取所有 r 中的最大值即为全局答案。样例 abcabcbb 中窗口依次扩张到 abc，遇到第二个 a 时 l 跳到 1，最终最优长度 3，对应子串 abc。',
    },
    {
      title: '易错点',
      body: 'l 只能单调右移，不能回退，所以更新写成 l = max(l, last[c] + 1)；last[c] 要在判断之后更新为 r；输出子串时用 bestL、bestR 记录最优区间，不要用最后的窗口区间。',
    },
  ],
  oj: ['lc-3'],
  related: ['advanced/two-pointers', 'array-string/kmp'],
  status: 'ready',
});
