import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/infix-to-postfix',
  title: '中缀表达式转后缀',
  category: 'stack-queue',
  subtitle: '操作数直接输出、运算符在栈里比优先级，把中缀式改写成后缀式。',
  difficulty: 3,
  tags: ['栈', '表达式', '优先级'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行中缀表达式（操作数为单个小写字母，可含 + - * / 与括号，不含空格）',
    presets: [
      { name: '含括号：(a+b)*c', text: '(a+b)*c' },
      { name: '比优先级：a+b*c', text: 'a+b*c' },
      { name: '同级左结合：a*b+c*d', text: 'a*b+c*d' },
      { name: '连减：a+b-c', text: 'a+b-c' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'ab+c*',
  complexity: {
    time: 'O(n)（每个运算符最多进栈出栈各一次）',
    space: 'O(n)',
  },
  sections: [
    {
      title: '算法思想',
      body: '从左到右扫描中缀式：遇到操作数直接输出；遇到左括号入栈；遇到右括号就一直弹栈输出直到遇见左括号；遇到运算符则先把栈中所有优先级不低于它的运算符弹出输出，再把自己压栈。扫描结束后弹出剩余运算符。',
    },
    {
      title: '为什么这样能得到后缀式',
      body: '后缀式的特点是「先算的运算符先出现」。栈顶运算符优先级高，说明它应该比当前运算符先计算，所以要先输出；左括号是屏障，遇到它之前不能越过；括号内的运算算完后，弹出到左括号为止正好把括号内要算的都输出了。',
    },
    {
      title: '易错点',
      body: '左括号不进入后缀序列，弹出它时不要输出；判断「优先级不低于」要用 >=，这样同级运算符是左结合；扫描结束后别忘记清空栈；右括号出栈时要用 top >= 0 保护，防止不匹配的表达式越界。',
    },
  ],
  oj: [],
  related: ['stack-queue/postfix-eval', 'stack-queue/bracket-match'],
  chapter: 'stack-queue',
  status: 'ready',
});
