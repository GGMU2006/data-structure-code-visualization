import source from './main.cpp?raw';
import vectorSource from './main-vector.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/inversion',
  title: '归并排序求逆序对',
  category: 'sort',
  subtitle: '在归并合并时统计右段先出的元素，一次累加左段剩余个数，O(n log n) 求逆序对。',
  difficulty: 2,
  tags: ['归并排序', '逆序对', '分治'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  variants: [
    { id: 'vector', label: 'vector 写法', entry: 'main-vector.cpp', files: { 'main-vector.cpp': vectorSource }, expectedOutput: '4' },
  ],
  input: {
    label: '输入格式：第一行 n（0..64），第二行 n 个整数；n 超限会给出诊断并结束',
    presets: [
      { name: '混合序列（5 个）', text: '5\n3 2 1 5 4' },
      { name: '完全逆序（5 个）', text: '5\n5 4 3 2 1' },
      { name: '已经有序（4 个）', text: '4\n1 2 3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '4',
  complexity: {
    time: 'O(n log n)',
    space: 'O(n) 辅助数组',
    stable: true,
  },
  sections: [
    { title: '为什么能一次累加', body: '合并时左段 [i..mid] 已经有序。右段当前元素 A[j] 先出，说明它小于左段从 i 到 mid 的每个元素，因此一次产生 mid-i+1 个逆序对。' },
    { title: '与归并排序的关系', body: '排序本身只改变次序，不记录逆序数；本题在“右段先出”这一分支累加答案，递归结构、合并和复制回原数组都与归并排序一致。' },
    { title: '易错点', body: '相等时应先取左段，避免把相等元素误算成逆序对；ans 要用整型或长整型并注意上界；复制回原数组的范围是 [left,right]。' },
  ],
  oj: [],
  related: ['sort/merge', 'sort/count', 'advanced/two-pointers'],
  chapter: 'sort',
  status: 'ready',
});
