import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/static-list',
  title: '静态链表',
  category: 'linear',
  subtitle: '用数组模拟链表：data 存值、next 存下标，删除只改游标。',
  difficulty: 2,
  tags: ['数组', '游标', '静态链表'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行删除位置 pos（1 基，按逻辑顺序）',
    presets: [
      { name: '5 个元素删第 2 个', text: '5\n11 22 33 44 55\n2' },
      { name: '4 个元素删表头', text: '4\n7 8 9 6\n1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '55 44 33 22 11\ndeleted 44\n55 33 22 11',
  complexity: {
    time: 'O(n)（找位置 O(n)，改游标 O(1)）',
    space: 'O(n)（两个数组，无指针开销）',
  },
  sections: [
    {
      title: '算法思想',
      body: '静态链表把「指针」换成数组下标：data[i] 存数据，next[i] 存逻辑后继所在的下标，-1 表示链表结束。遍历时用 p = next[p] 在数组里跳着走，物理下标相邻与否都不影响逻辑顺序。',
    },
    {
      title: '为什么这样设计',
      body: '在没有指针的语言（如早期 BASIC、Fortran）里也能实现链表；同时元素集中在一片连续空间里，缓存友好，还不需要 malloc 的开销。插入删除同样只改游标，不移动元素。',
    },
    {
      title: '易错点',
      body: '游标的结束标记要和合法下标区分开（这里用 -1，不能用 0）；删除表头元素时要改 head，而不是 next[-1]；被删元素的数据仍留在数组里，只是不再被游标链引用。',
    },
  ],
  oj: [],
  related: ['linear/sequence-delete', 'linear/singly-delete'],
  chapter: 'linear',
  status: 'ready',
});
