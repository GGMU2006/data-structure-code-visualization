import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'search/hash-chaining',
  title: '哈希表-拉链法',
  category: 'search',
  subtitle: '冲突的关键字挂成一条链，桶数组只存每条链的头指针。',
  difficulty: 2,
  tags: ['哈希', '链表', '冲突处理'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n p q（关键字数、桶数、查询数），第二行 n 个关键字，第三行 q 个待查关键字',
    presets: [
      { name: '8 个关键字，模 7（教材样例）', text: '8 7 3\n22 41 53 46 30 13 1 67\n46 30 99' },
      { name: '6 个关键字，模 7', text: '6 7 2\n12 7 22 5 17 3\n12 21' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    '0:\n1: 1 22\n2: 30\n3:\n4: 67 46 53\n5:\n6: 13 41\nsearch 46: found, cmp = 2\nsearch 30: found, cmp = 1\nsearch 99: not found, cmp = 2',
  complexity: {
    time: '插入 O(1)；查找平均 O(1 + α)，α = n / p 为装填因子',
    space: 'O(n + p)：n 个结点加 p 个桶',
  },
  sections: [
    {
      title: '结构设计',
      body: '桶数组 H 有 p 个元素，每个元素是一条链的头指针，链上结点存关键字和 next。插入时用 h = key % p 算出桶号，直接头插到该桶链首，O(1) 完成，不会有“表满”问题，装填因子可以大于 1。',
    },
    {
      title: '查找过程',
      body: '先算桶号 h，再在第 h 条链上顺序比较：命中就返回，走到链尾为空说明不存在。查找代价取决于链长，平均链长就是装填因子 α = n / p。样例中 46 落在 4 号桶，链是 67→46→53，比到第 2 个结点命中。',
    },
    {
      title: '与开放定址的对比',
      body: '拉链法把冲突元素放到链表里，删除只需摘链，实现简单，且装填因子大时性能下降平缓；缺点是结点要额外存 next 指针，且链表结点分散在堆上，缓存不友好。开放定址法把元素都放在表内，缓存友好，但删除必须用墓碑标记。',
    },
    {
      title: '易错点',
      body: '头插后一定要把新结点指向原来的链首，再更新桶指针，顺序不能反；查找循环要同时判断 cur != NULL 与 cur->data != key；桶数 p 最好取质数，能让关键字分布更均匀。',
    },
  ],
  oj: [],
  related: ['search/hash-open-address', 'search/linear-sentinel', 'linear/singly-tail'],
  chapter: 'search',
  status: 'ready',
});
