import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'linear/circular-josephus',
  title: '循环链表-约瑟夫环',
  category: 'linear',
  subtitle: 'n 个人围成一圈报数，报到 m 的人出列，输出完整的出列顺序。',
  difficulty: 2,
  tags: ['循环链表', '指针', '约瑟夫环'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行两个整数 n（人数）与 m（报数上限）',
    presets: [
      { name: '5 人报数 3', text: '5 3' },
      { name: '7 人报数 2', text: '7 2' },
      { name: '6 人报数 1', text: '6 1' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '3 1 5 2 4',
  complexity: {
    time: 'O(n · m)',
    space: 'O(n)',
  },
  sections: [
    {
      title: '算法思想',
      body: '把 n 个人建成一个循环单链表，表尾的 next 指回表头，这样「数到末尾再从头数」就自然实现了。每一轮从当前位置沿 next 走 m-1 步，停下的结点出列：让它的前驱指向它的后继，然后 free。',
    },
    {
      title: '为什么用循环链表',
      body: '普通单链表数到表尾就断了，需要额外判断「回到表头」；循环链表把表尾和表头连成一个环，报数只是不断执行 p = p->next，代码更短也更符合问题模型。',
    },
    {
      title: '易错点',
      body: '只剩一个结点时它自己指向自己，若还按「前驱指向后继」处理会把自己 free 掉再访问，必须单独收尾；pre 要始终指向出列者的前驱，否则摘链后找不到环的入口；m=1 时内层循环一次也不走。',
    },
  ],
  oj: [],
  related: ['linear/singly-tail', 'linear/reverse'],
  chapter: 'linear',
  status: 'ready',
});
