import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/binary-insert',
  title: '折半插入排序',
  category: 'sort',
  subtitle: '用折半查找在有序区里定位插入点，再一次性后移空出位置。',
  difficulty: 2,
  tags: ['插入排序', '二分查找', '稳定'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '已有序（最好情况）', text: '6\n1 2 3 4 5 6' },
      { name: '完全逆序（最坏情况）', text: '6\n6 5 4 3 2 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: 'O(n²)（比较 O(n log n)，移动 O(n²)）',
    space: 'O(1)',
    stable: true,
  },
  sections: [
    {
      title: '算法思想',
      body: '插入排序的比较和移动是两件独立的事。既然有序区本身有序，就可以用折半查找把“找位置”这一步的比较次数从 O(i) 降到 O(log i)：维护 low=0、high=i-1，每次取 mid 与 key 比较，最终 low 就是 key 该插入的下标。确定位置后，再把 A[low..i-1] 整体后移一位。',
    },
    {
      title: '与直接插入的对比',
      body: '折半插入只减少了比较次数，元素移动次数仍是 O(n²)，所以总时间复杂度依旧是 O(n²)，空间 O(1)。对“比较很贵、移动很便宜”的数据（如长记录）更有价值。',
    },
    {
      title: '易错点',
      body: '循环条件是 low <= high，结束时 low > high；落点是 low，不是 mid；后移必须从后往前进行，否则前面的元素会覆盖后面的值；判断用 A[mid] > key 保证相等元素不跨过，从而保持稳定。',
    },
  ],
  oj: [],
  related: ['sort/insert', 'search/binary-search', 'sort/shell'],
  chapter: 'sort',
  status: 'ready',
});
