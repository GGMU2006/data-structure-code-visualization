import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'array-string/naive-match',
  title: '朴素模式匹配',
  category: 'array-string',
  subtitle: '主串每个起点都逐个字符比对，失配就整体后移一位。',
  difficulty: 1,
  tags: ['字符串', '模式匹配', '暴力'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行主串 S，第二行模式串 T（均不含空格，长度不超过 10）',
    presets: [
      { name: '两处匹配', text: 'abcabcacb\nabc' },
      { name: '找不到', text: 'ababcd\nabd' },
      { name: '重叠匹配', text: 'aaaaa\naa' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: 'matches: 0 3',
  complexity: {
    time: 'O(n·m)，最坏情况每轮都要比较到最后一个字符',
    space: 'O(1)，只需要两个下标',
  },
  sections: [
    {
      title: '算法思想',
      body: '枚举主串中所有可能的起点 i（0 ≤ i ≤ n-m），从 i 开始与模式串逐字符比较；一旦某个字符不同就立刻放弃这个起点，i 加 1 重来。某个起点能比到模式串末尾，就说明找到了一次匹配。',
    },
    {
      title: '最坏情况',
      body: '当主串是 aaaa…a、模式串是 aaa…ab 时，每一轮都要比较到最后一个字符才失配，总比较次数接近 n·m。朴素算法的问题在于：失配后主串指针要回退到 i+1，之前比较过的信息全部作废。',
    },
    {
      title: '易错点',
      body: '起点上界是 n-m 而不是 n，否则模式串会越界；内层比较要用 S[i+j] 与 T[j] 对齐；失配后 i 后移一位、j 归零，两个指针的更新不能写错。',
    },
  ],
  oj: [],
  related: ['array-string/kmp'],
  chapter: 'array-string',
  status: 'ready',
});
