import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/monotonic-stack',
  title: '单调栈-下一个更大元素',
  category: 'stack-queue',
  subtitle: '维护一个下标栈，新元素一来就把比它小的栈顶全部弹掉并记答案。',
  difficulty: 2,
  tags: ['栈', '单调栈', '下一个更大元素'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（对每个元素求它右边第一个更大的数）',
    presets: [
      { name: '交错升降', text: '5\n2 1 5 3 4' },
      { name: '单调递增（全都有答案）', text: '4\n1 2 3 4' },
      { name: '单调递减（全无答案）', text: '4\n4 3 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '5 5 -1 4 -1',
  complexity: {
    time: 'O(n)（每个下标进栈、出栈各一次）',
    space: 'O(n)',
  },
  sections: [
    {
      title: '算法思想',
      body: '从左往右扫描，用一个栈保存「还没找到答案」的下标，并保证栈内下标对应的值单调不增。来一个新元素 A[i] 时，只要它比栈顶下标对应的值大，栈顶就找到了答案 A[i]，弹出并记录；重复到栈顶不小于 A[i] 为止，再把 i 压栈。',
    },
    {
      title: '为什么是 O(n)',
      body: '每个下标最多进栈一次、出栈一次，所以内层 while 的总执行次数不超过 n，均摊下来整个算法是 O(n)，比每个位置向右暴力的 O(n²) 快得多。暴力做法的问题在于，它会把同一段「下降区间」反复扫描。',
    },
    {
      title: '易错点',
      body: '栈里存下标而不是值，否则无法确定答案属于哪个位置；比较用 A[st[top]] < A[i]，若要找「下一个更大或相等」需改成 <=；扫描结束后栈里的下标没有答案，必须保持初始值 -1。',
    },
  ],
  oj: [],
  related: ['stack-queue/stack-sequence', 'stack-queue/deque'],
  chapter: 'stack-queue',
  status: 'ready',
});
