import source from './main.cpp?raw';
import vectorSource from './main-vector.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/count',
  title: '计数排序',
  category: 'sort',
  subtitle: '不比较元素，统计频次、做前缀和，再从右往左稳定放回输出数组。',
  difficulty: 2,
  tags: ['非比较排序', '计数', '稳定'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  variants: [
    { id: 'vector', label: 'vector 写法', entry: 'main-vector.cpp', files: { 'main-vector.cpp': vectorSource }, expectedOutput: '1 1 2 3 3 3 4 4' },
  ],
  input: {
    label: '输入格式：第一行 n（0..64），第二行 n 个 0..63 的非负整数；超出范围会给出诊断并结束',
    presets: [
      { name: '含重复元素（8 个）', text: '8\n4 1 3 4 3 2 1 3' },
      { name: '已经有序（6 个）', text: '6\n1 2 3 4 5 6' },
      { name: '全部相同（5 个）', text: '5\n3 3 3 3 3' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '1 1 2 3 3 3 4 4',
  complexity: {
    time: 'O(n + k)，k 为最大值',
    space: 'O(n + k)',
    stable: true,
  },
  sections: [
    { title: '算法思想', body: '统计每个值出现次数，做前缀和后 C[v] 表示小于等于 v 的元素个数；从右往左扫描原数组，把元素放到 C[A[i]]-1 的位置，保证相同值按原次序落位。' },
    { title: '为什么稳定', body: '从右往左放置时，后出现的相同值先落位到更靠后的位置，先出现的相同值随后落到它前面，相对次序保持不变。' },
    { title: '适用边界', body: '计数排序要求值域 k 不大；k 远大于 n 时空间和初始化成本会超过比较排序，且只适合整数或可映射为下标的键。' },
  ],
  oj: [],
  related: ['sort/radix', 'sort/merge', 'sort/quick'],
  chapter: 'sort',
  status: 'ready',
});
