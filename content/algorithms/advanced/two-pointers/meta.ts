import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'advanced/two-pointers',
  title: '三数之和',
  category: 'advanced',
  subtitle: '排序后固定一个数，左右指针夹逼并跳过重复解。',
  difficulty: 3,
  tags: ['双指针', '排序', '去重'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（可含负数）',
    presets: [
      { name: '含重复元素（6 个数）', text: '6\n-1 0 1 2 -1 -4' },
      { name: '全零（4 个数）', text: '4\n0 0 0 0' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '-1 -1 2\n-1 0 1',
  complexity: { time: 'O(n²)', space: 'O(1)（不计排序）' },
  sections: [
    {
      title: '双指针夹逼',
      body: '先升序排序。固定第一个数 a[i]，在它右边令 l = i+1、r = n-1：若 a[i]+a[l]+a[r] == 0 就输出；若和小于 0，说明需要更大的数，l 右移；若和大于 0，说明需要更小的数，r 左移。每轮至少移动一个指针，所以内层是线性的，总复杂度 O(n²)。',
    },
    {
      title: '去重',
      body: '两类重复要处理：外层若 a[i] == a[i-1] 直接跳过，避免同一组解以相同的第一个数重复出现；找到一组解后，先把 l 推到与 a[l] 不同的位置、把 r 拉到与 a[r] 不同的位置，再各移动一步。样例排序后为 -4 -1 -1 0 1 2，i=0 无解，i=1 时先找到 (-1,-1,2)，再找到 (-1,0,1)。',
    },
    {
      title: '易错点',
      body: '必须先排序再双指针，否则“和太小就右移左指针”不成立；外层循环到 n-3 即可；找到解后跳重复时要注意 l < r 的边界，否则可能越界或漏解。',
    },
  ],
  oj: ['lc-15'],
  related: ['advanced/sliding-window', 'sort/quick'],
  status: 'ready',
});
