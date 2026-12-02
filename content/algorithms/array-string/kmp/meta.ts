import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/kmp',
  title: 'KMP 算法',
  category: 'array-string',
  subtitle: '预处理 next 数组，失配时模式串跳转、主串指针不回退。',
  difficulty: 3,
  tags: ['字符串', 'next 数组', 'KMP'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行主串 S，第二行模式串 T（均不含空格，长度不超过 10）',
    presets: [
      { name: '匹配 abc', text: 'abcabcacb\nabc' },
      { name: '匹配 abcab', text: 'ababcab\nabcab' },
      { name: '找不到', text: 'ababcd\nabd' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'next: -1 0 0\nmatch at 0',
  complexity: {
    time: 'O(n+m)，求 next 与匹配都是线性的',
    space: 'O(m)，额外一个 next 数组',
  },
  sections: [
    {
      title: '为什么主串不回退',
      body: '朴素算法失配后把主串指针退回去重比，浪费了已经匹配成功的前缀信息。KMP 注意到：已经匹配的那一段里，模式串的某个前缀可能和它的后缀相同。失配时只需把模式串右滑到“最长相等前后缀”的位置，主串指针不动。',
    },
    {
      title: 'next 数组的定义',
      body: '本实现采用 0 基写法：nxt[0] = -1，nxt[j] 表示模式串前 j 个字符的最长相等前后缀长度。求法是一个自匹配过程：相等就一起后移并记录 nxt[j]=k；失配就令 k = nxt[k] 继续回退。教材常用 1 基写法，next[j] = nxt[j] + 1，两者只差一个偏移。',
    },
    {
      title: '易错点',
      body: '求 next 时循环到 m-1 即可（nxt[m-1] 是最后一个需要的值）；匹配时 j == -1 也要当作“可以前进”处理；失配只改 j，改 i 就退回朴素算法了。',
    },
  ],
  oj: [],
  related: ['array-string/naive-match'],
  chapter: 'array-string',
  status: 'ready',
});
