import source from './main.c?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'search/binary-search',
  title: '折半查找',
  category: 'search',
  subtitle: '每轮比较中点，把有序表折掉一半，比较次数是对数级。',
  difficulty: 1,
  tags: ['查找', '二分', '有序表'],
  entry: 'main.c',
  files: { 'main.c': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个升序整数，第三行待查关键字 key',
    presets: [
      { name: '11 个元素，查找 21', text: '11\n7 14 18 21 23 29 31 35 38 42 46\n21' },
      { name: '11 个元素，查找 30（失败）', text: '11\n7 14 18 21 23 29 31 35 38 42 46\n30' },
      { name: '7 个元素，查找 46（失败）', text: '7\n7 14 18 21 23 29 31\n46' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'index = 3\ncmp = 3',
  complexity: {
    time: 'O(log n)：最多 ⌈log₂(n+1)⌉ 次比较',
    space: 'O(1)',
  },
  sections: [
    {
      title: '算法思想',
      body: '用 low 与 high 夹住“答案可能存在”的区间，取中点 mid = (low + high) / 2。若 A[mid] 等于 key 就命中；若 A[mid] 偏小，说明答案只可能在中点右边，令 low = mid + 1；偏大则令 high = mid - 1。区间每轮缩小一半，直到命中或区间为空。',
    },
    {
      title: '样例过程',
      body: '在 11 个元素里找 21：第一轮 low=0、high=10，mid=5，A[5]=29 偏大，high 变成 4；第二轮 mid=2，A[2]=18 偏小，low 变成 3；第三轮 mid=3，A[3]=21 命中，共比较 3 次。若把 11 个元素逐个比较，最坏要 11 次。',
    },
    {
      title: '判定树与复杂度',
      body: '把每轮的中点画成结点，就得到一棵平衡的判定树，树高约为 ⌈log₂(n+1)⌉。查找成功的比较次数等于结点层数，查找失败则走到某个空指针，所以成功和失败都只需 O(log n) 次比较，前提是表必须有序且顺序存储。',
    },
    {
      title: '易错点',
      body: '循环条件是 low <= high，写成 low < high 会漏掉只剩一个元素的情况；low 与 high 的更新必须写成 mid+1 / mid-1，否则区间不缩小会死循环；循环结束后 mid 只是最后一次的中点，必须再判断 A[mid] 是否真的等于 key。',
    },
  ],
  oj: [],
  related: ['search/linear-sentinel', 'sort/binary-insert', 'tree/bst-search'],
  chapter: 'search',
  status: 'ready',
});
