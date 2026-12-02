import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'stack-queue/bracket-match',
  title: '栈-括号匹配',
  category: 'stack-queue',
  subtitle: '左括号入栈，右括号就和栈顶配对，最后栈空才算合法。',
  difficulty: 1,
  tags: ['栈', '字符串', '匹配'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行不含空格的括号串（只含 ( ) [ ] { }）',
    presets: [
      { name: '合法嵌套', text: '([{}])' },
      { name: '交叉嵌套', text: '([)]' },
      { name: '左括号多余', text: '(()' },
      { name: '右括号多余', text: '())' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'YES',
  complexity: {
    time: 'O(n)（每个字符最多进栈出栈一次）',
    space: 'O(n)（最坏情况全是左括号）',
  },
  sections: [
    {
      title: '算法思想',
      body: '括号必须「就近配对」，这正好是栈的后进先出：遇到左括号就入栈，遇到右括号就和栈顶比较——同类则弹出，异类或栈空则失败。扫描结束后栈还必须为空，否则说明有左括号没等到它的右括号。',
    },
    {
      title: '两种失败情形',
      body: '一是右括号多余：栈已经空了却还要配对；二是左括号多余：扫描完栈里还剩着左括号。中间还可能出现类型不匹配，例如 ([)] 里 ) 遇到的是 [。三种情况都要判失败。',
    },
    {
      title: '易错点',
      body: '右括号分支里必须先判空再读 st[top]，否则 top = -1 会越界；配对失败要立即 break，不能继续扫描；最后的栈空检查不能漏，(() 只靠边扫描边配对是发现不了的。',
    },
  ],
  oj: [],
  related: ['stack-queue/stack-sequence', 'stack-queue/infix-to-postfix'],
  chapter: 'stack-queue',
  status: 'ready',
});
