import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/sequence-traverse',
  title: '顺序表-存储与遍历',
  category: 'linear',
  subtitle: '用一段连续空间顺序存放元素，按下标从头到尾访问一遍。',
  difficulty: 1,
  tags: ['数组', '遍历', '随机访问'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数（依次存入 A[0..n-1]）',
    presets: [
      { name: '5 个元素', text: '5\n3 8 1 6 9' },
      { name: '4 个元素', text: '4\n2 4 6 8' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3 8 1 6 9\nsum = 27',
  complexity: {
    time: 'O(n) 遍历；按下标访问单个元素 O(1)',
    space: 'O(n) 存放元素',
  },
  sections: [
    {
      title: '算法思想',
      body: '顺序表把逻辑上相邻的元素存放在物理上相邻的存储单元里，只要知道首地址和下标，就能用「首地址 + i × 元素大小」直接算出 A[i] 的位置，因此随机访问是 O(1)。遍历就是让下标 i 从 0 递增到 n-1，逐个读出元素。',
    },
    {
      title: '存储特点',
      body: '优点是支持随机访问、存储密度高、没有指针开销；缺点是容量固定，插入删除要移动大量元素，并且要求一整块连续空间。',
    },
    {
      title: '易错点',
      body: '合法下标是 0..n-1，写成 1..n 会越界；遍历求和时 sum 必须先初始化为 0；表长 n 是逻辑长度，和数组容量 MAXSIZE 不是一回事。',
    },
  ],
  oj: [],
  related: ['linear/sequence-insert', 'linear/sequence-search'],
  chapter: 'linear',
  status: 'ready',
});
