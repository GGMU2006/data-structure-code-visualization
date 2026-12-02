import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/huffman',
  title: '哈夫曼树-构建与编码',
  category: 'tree',
  subtitle: '每次合并权值最小的两棵树，自底向上构造最优前缀编码。',
  difficulty: 3,
  tags: ['哈夫曼', '贪心', 'WPL'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n，第二行 n 个权值（叶子结点数不超过 8）',
    presets: [
      { name: '五个叶子', text: '5\n7 5 2 4 9' },
      { name: '四个叶子', text: '4\n1 2 3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'codes: 5:00 2:010 4:011 7:10 9:11\nWPL = 60',
  complexity: {
    time: 'O(n²)，本实现每轮线性扫描找两个最小权值（用堆可优化到 O(n log n)）',
    space: 'O(n)，共 2n-1 个结点',
  },
  sections: [
    {
      title: '贪心策略',
      body: '把每个权值看成一棵只有根的树。反复取出权值最小的两棵树，合并成一棵新树（新根权值为两者之和，左右孩子就是这两棵树），直到只剩一棵。权值小的叶子被压在深处，权值大的叶子离根更近，总带权路径长度最小。',
    },
    {
      title: '编码与 WPL',
      body: '从根到叶子的路径上，向左记 0、向右记 1，就得到该叶子的哈夫曼编码。由于每个字符都在叶子上，任何编码都不会是另一个编码的前缀（前缀码），解码无歧义。WPL 等于每个叶子权值乘以其深度之和，也等于所有合并时产生的新权值之和。',
    },
    {
      title: '易错点',
      body: '每次必须取“当前森林中”最小的两个，已合并的树不能再次参与；n 个叶子共需 n-1 次合并、2n-1 个结点；左右孩子交换会得到不同的编码，但编码长度和 WPL 不变，本实现规定权值小的放左边。',
    },
  ],
  oj: [],
  related: ['greedy/merge-fruit', 'tree/bst-insert'],
  chapter: 'tree',
  status: 'ready',
});
