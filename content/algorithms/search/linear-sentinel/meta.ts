import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'search/linear-sentinel',
  title: '顺序查找-哨兵',
  category: 'search',
  subtitle: '把关键字放进 0 号哨兵，从表尾往前找，循环无需判断越界。',
  difficulty: 1,
  tags: ['查找', '哨兵', '顺序表'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数，第三行待查关键字 key（0 号位置留给哨兵）',
    presets: [
      { name: '8 个元素，查找 92', text: '8\n21 37 88 19 92 5 64 56\n92' },
      { name: '8 个元素，查找 100（失败）', text: '8\n21 37 88 19 92 5 64 56\n100' },
      { name: '6 个元素，查找 5', text: '6\n11 23 5 47 59 68\n5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'pos = 5\ncmp = 4',
  complexity: {
    time: 'O(n)：最好 1 次，最坏 n+1 次比较',
    space: 'O(1) 额外空间（哨兵占一个数组单元）',
  },
  sections: [
    {
      title: '哨兵的作用',
      body: '顺序查找的下标一旦减小到 0 以下就会越界，所以普通写法每轮都要判断 i >= 1。把待查关键字 key 预先放进 A[0]，循环条件只写 A[i] != key 就够了：若表里没有 key，i 一定停在 0，正是哨兵挡住了越界。',
    },
    {
      title: '样例过程',
      body: '数据放在 A[1] 到 A[8]，key = 92 写进 A[0]。从 i = 8 开始：A[8]=56、A[7]=64、A[6]=5 都不等，i 依次减到 5 时 A[5]=92 相等，循环结束在位置 5。连同最后一次成功比较，一共比较 4 次。',
    },
    {
      title: '查找失败的判定',
      body: '循环结束后若 i == 0，说明只跟哨兵相等，表里原本没有这个关键字，返回 0 表示失败；否则 i 就是该元素在表中的位置。哨兵技巧把“比较元素 + 判断越界”两次判断合并成一次，常数更小。',
    },
    {
      title: '易错点',
      body: '数据必须从 A[1] 开始存，A[0] 专供哨兵；查找失败时的比较次数是 n+1 次（每个元素一次 + 哨兵一次），别漏算哨兵；哨兵值会在查找中被覆盖，不能把它当成真实数据。',
    },
  ],
  oj: [],
  related: ['search/binary-search', 'linear/sequence-search', 'search/hash-chaining'],
  chapter: 'search',
  status: 'ready',
});
