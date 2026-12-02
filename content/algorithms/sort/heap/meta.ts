import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/heap',
  title: '堆排序',
  category: 'sort',
  subtitle: '先把数组建成大根堆，再反复把堆顶换到末尾并恢复堆性质。',
  difficulty: 3,
  tags: ['选择排序', '堆', '不稳定'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个整数',
    presets: [
      { name: '教材样例（8 个）', text: '8\n49 38 65 97 76 13 27 49' },
      { name: '完全逆序', text: '6\n6 5 4 3 2 1' },
      { name: '已有序', text: '6\n1 2 3 4 5 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 65 76 97',
  complexity: {
    time: 'O(n log n)（建堆 O(n) + n-1 次下沉，每次 O(log n)）',
    space: 'O(1)',
    stable: false,
  },
  sections: [
    {
      title: '算法思想',
      body: '把数组看成完全二叉树的层序存储：A[i] 的左孩子是 A[2i+1]、右孩子是 A[2i+2]，父结点下标是 (i-1)/2。堆排序分两步：先自底向上把所有非叶结点下沉，建成大根堆（此时 A[0] 最大）；然后反复把 A[0] 与当前末尾元素交换，堆规模减一，再让新的堆顶下沉复原，末尾就依次累积出升序序列。',
    },
    {
      title: '为什么建堆是 O(n)',
      body: '从最后一个非叶结点 n/2-1 开始往前下沉，高度为 h 的结点最多下沉 h 层。各层结点数与高度相乘求和后是 O(n)，而不是 O(n log n)。真正 O(n log n) 来自后面 n-1 次“取堆顶 + 下沉”。',
    },
    {
      title: '易错点',
      body: '孩子下标是 2i+1 与 2i+2（0 基），写成 2i、2i+1 就成了 1 基的写法；先比较两个孩子选出较大者，再和父结点比较；交换后要把 i 更新为 child 继续下沉；每轮堆的有效长度是 end 而不是 n；堆排序不稳定，且不适合链式存储。',
    },
  ],
  oj: [],
  related: ['sort/select', 'tree/huffman', 'greedy/merge-fruit'],
  chapter: 'sort',
  status: 'ready',
});
