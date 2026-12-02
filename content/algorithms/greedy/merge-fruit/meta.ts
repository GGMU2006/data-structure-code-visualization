import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'greedy/merge-fruit',
  title: '合并果子',
  category: 'greedy',
  subtitle: '每次合并最小的两堆，总代价最小——用有序数组模拟堆。',
  difficulty: 2,
  tags: ['贪心', '哈夫曼', '优先队列'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 堆果子的重量',
    presets: [
      { name: '四堆（1 2 3 4）', text: '4\n1 2 3 4' },
      { name: '三堆（5 5 5）', text: '3\n5 5 5' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '19',
  complexity: { time: 'O(n²)（有序数组插入；用堆可做到 O(n log n)）', space: 'O(n)' },
  sections: [
    {
      title: '贪心策略',
      body: '排序键是果堆重量，按升序排列；选择顺序是每一轮都取最轻的两堆合并，把新堆重量累加到总代价，再插回有序序列。样例 1、2、3、4：先合并 1+2=3（代价 3），再合并 3+3=6（代价 9），最后合并 4+6=10（总代价 19）。',
    },
    {
      title: '正确性：哈夫曼论证',
      body: '把合并过程看成一棵二叉树：每堆果子对总代价的贡献是“重量 × 深度”。要让总代价最小，就应让轻的堆在更深的层、重的堆在更浅的层。每次取最小的两堆作为兄弟结点，正是哈夫曼树的构造规则，因此贪心最优。',
    },
    {
      title: '易错点',
      body: '合并后产生的新堆必须参与后续比较，不能只在原数组里两两相加；总代价是每次合并代价之和，不是最后剩下的那一堆；用数组模拟时插入位置要保持有序，否则贪心取到的就不是最小两堆。',
    },
  ],
  oj: ['lg-p1090'],
  related: ['tree/huffman', 'dp/stone-merge'],
  chapter: 'greedy',
  status: 'ready',
});
