import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/radix',
  title: '基数排序',
  category: 'sort',
  subtitle: '按个位、十位、百位依次分配到十个桶并收回，不做元素比较。',
  difficulty: 2,
  tags: ['分配排序', '桶', '稳定', '非比较'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个非负整数',
    presets: [
      { name: '乱序三位数（6 个）', text: '6\n7 32 105 61 3 88' },
      { name: '两位数（5 个）', text: '5\n10 2 33 4 25' },
      { name: '教材样例（8 个）', text: '8\n73 22 93 43 55 14 28 65' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3 7 32 61 88 105',
  complexity: {
    time: 'O(d · (n + r))，d 为最大位数、r=10 为桶数',
    space: 'O(n + r)',
    stable: true,
  },
  sections: [
    {
      title: '算法思想',
      body: '基数排序是分配类排序，不比较元素大小。把每个关键字看成 d 位十进制数，从最低位（个位）开始，按当前位的数字把元素分配进 0~9 号桶，再按桶号顺序收回数组。因为每一轮分配都是稳定的，低位排好后高位排序不会打乱低位的次序，d 轮之后整个序列有序（LSD 最低位优先法）。',
    },
    {
      title: '为什么必须稳定',
      body: '第 k 轮按第 k 位分配时，桶内元素的相对次序沿用上一轮的结果，恰好就是“低位已有序”。如果分配或收集不稳定，上一轮排好的低位次序会被破坏，最终结果就错了。代码中“追加到桶尾 + 按桶号顺序收回”正好保证先进先出。',
    },
    {
      title: '易错点',
      body: '每轮开始前必须把 cnt 清零，否则桶计数会沿用上一轮；取当前位数字用 A[i] / exp % 10，注意先除后模；exp 每轮乘 10，循环条件是 maxv / exp > 0；本实现只适用于非负整数，负数需要先分离符号位或整体加上偏移量；桶的容量要按 n 申请。',
    },
  ],
  oj: [],
  related: ['sort/merge', 'search/hash-chaining', 'sort/select'],
  chapter: 'sort',
  status: 'ready',
});
