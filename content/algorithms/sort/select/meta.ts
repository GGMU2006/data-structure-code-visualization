import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/select',
  title: '简单选择排序',
  category: 'sort',
  subtitle: '每轮从未排序区找出最小值，与未排序区的第一个元素交换。',
  difficulty: 1,
  tags: ['选择排序', '不稳定', '交换次数少'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '已有序', text: '6\n1 2 3 4 5 6' },
      { name: '完全逆序', text: '6\n6 5 4 3 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: 'O(n²)（比较次数固定 n(n-1)/2，与初始序列无关）',
    space: 'O(1)',
    stable: false,
  },
  sections: [
    {
      title: '算法思想',
      body: '把序列分成已排序区和未排序区。每一轮扫描整个未排序区，用 min 记住最小值下标，扫描结束后把 A[min] 与未排序区的第一个元素 A[i] 交换。交换一次就确定一个元素的最终位置，n-1 轮后全部有序。',
    },
    {
      title: '特点',
      body: '比较次数恒为 n(n-1)/2，不受输入数据影响，因此最好、最坏、平均都是 O(n²)。但它每轮最多只交换一次，总共最多 n-1 次交换，在“元素移动代价高”的场合比冒泡和直接插入更省。',
    },
    {
      title: '易错点',
      body: 'min 的初值是 i 而不是 0；内层循环从 i+1 开始，避免自己和自己比较；交换前判断 min != i 可省一次无谓赋值；选择排序会跨越相等元素交换，所以不稳定，例如 5 5 2 第一轮就把第一个 5 换到了末尾。',
    },
  ],
  oj: [],
  related: ['sort/heap', 'sort/bubble', 'sort/insert'],
  chapter: 'sort',
  status: 'ready',
});
