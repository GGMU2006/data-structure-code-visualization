import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'search/hash-open-address',
  title: '哈希表-开放定址',
  category: 'search',
  subtitle: '冲突了就按线性探测往后找空槽，所有元素都住在表内。',
  difficulty: 3,
  tags: ['哈希', '探测', '冲突处理'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n size q（关键字数、表长、查询数），第二行 n 个关键字，第三行 q 个待查关键字',
    presets: [
      { name: '9 个关键字，表长 11（教材样例）', text: '9 11 3\n47 7 29 11 16 92 22 8 3\n29 3 100' },
      { name: '6 个关键字，表长 7', text: '6 7 2\n10 3 17 24 31 5\n31 8' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    '11 22 0 47 92 16 3 7 29 8 0\nsearch 29: found at 8, probe = 2\nsearch 3: found at 6, probe = 4\nsearch 100: not found, probe = 2',
  complexity: {
    time: '查找平均 O(1 / (1 - α))，α = n / size 为装填因子',
    space: 'O(size)：表本身就是存储空间',
  },
  sections: [
    {
      title: '线性探测的规则',
      body: '插入时先算 h = key % size，若 T[h] 已被占用，就依次检查 h+1、h+2……走到表尾再回绕到 0，直到碰到空槽为止。查找走完全相同的探测路径：遇到等于 key 的槽就命中，遇到空槽就说明 key 不在表中。',
    },
    {
      title: '样例过程',
      body: '47、7、11、16、92 都一次落位；29 的 h=7 被 7 占了，于是探测到 8；22 的 h=0 被 11 占了，落到 1；8 的 h=8 被 29 占了，落到 9；3 的 h=3 依次被 47、92、16 占着，一直探测到 6 才落位。最终表长 11、装填因子 9/11。',
    },
    {
      title: '聚集现象与改进',
      body: '线性探测会把连续占用的槽连成一片，形成“一次聚集”：连续块越长，后面的关键字越容易落进块尾，平均探测次数迅速上升。改进办法是二次探测（±1²、±2²……）或再散列，但无论哪种都必须保证表长足够大、装填因子控制在 0.75 以下。',
    },
    {
      title: '易错点',
      body: '探测下标必须对表长取模，否则会越界；删除不能直接把槽清 0，否则会切断后续关键字的探测链，必须用墓碑标记；表满时插入会死循环，代码要能判断“表已满”。',
    },
  ],
  oj: [],
  related: ['search/hash-chaining', 'search/binary-search', 'search/linear-sentinel'],
  chapter: 'search',
  status: 'ready',
});
