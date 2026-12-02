import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/postfix-eval',
  title: '后缀表达式求值',
  category: 'stack-queue',
  subtitle: '操作数入栈，遇到运算符就弹出两个数算完再压回去，最后只剩答案。',
  difficulty: 2,
  tags: ['栈', '表达式', '求值'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 token 个数 k，第二行 k 个以空格分隔的 token（整数或 + - * /）',
    presets: [
      { name: '3 4 + 5 *', text: '5\n3 4 + 5 *' },
      { name: '6 2 3 * - 4 +', text: '7\n6 2 3 * - 4 +' },
      { name: '8 3 -', text: '3\n8 3 -' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '35',
  complexity: {
    time: 'O(k)（每个 token 只处理一次）',
    space: 'O(k)（栈的深度）',
  },
  sections: [
    {
      title: '算法思想',
      body: '后缀式的运算符出现在两个操作数之后，于是可以用一个栈从左到右扫描：遇到操作数就入栈；遇到运算符就弹出两个操作数，算出结果再压回栈。扫描结束时栈里剩下的唯一元素就是整个表达式的值。',
    },
    {
      title: '左右操作数的顺序',
      body: '先弹出的是右操作数 b，后弹出的才是左操作数 a，所以减法与除法必须写成 a - b、a / b。这是后缀式求值最容易写反的地方，一旦写反，8 3 - 会算成 3-8 = -5 而不是 5。',
    },
    {
      title: '易错点',
      body: '出栈两次前要保证栈里至少有两个元素（合法后缀式一定满足）；减法除法不满足交换律，顺序不能颠倒；整数除法直接截断；结果要压回同一个栈，继续参与后续运算。',
    },
  ],
  oj: [],
  related: ['stack-queue/infix-to-postfix', 'stack-queue/stack-sequence'],
  chapter: 'stack-queue',
  status: 'ready',
});
