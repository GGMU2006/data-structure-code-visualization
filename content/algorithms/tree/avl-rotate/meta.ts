import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'tree/avl-rotate',
  title: 'AVL-四种旋转',
  category: 'tree',
  subtitle: 'LL/RR 各一次单旋，LR/RL 需要两次旋转。',
  difficulty: 3,
  tags: ['AVL', '旋转', '平衡因子'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：一行 12 个整数，按顺序分成 4 组，每组 3 个依次插入',
    presets: [
      { name: '四种失衡（20 居中）', text: '30 20 10 10 20 30 30 10 20 10 30 20' },
      { name: '四种失衡（40 居中）', text: '60 40 20 20 40 60 60 20 40 20 60 40' },
    ],
    defaultIndex: 0,
  },
  expectedOutput:
    'LL case: 20 10 30\nRR case: 20 10 30\nLR case: 20 10 30\nRL case: 20 10 30',
  complexity: {
    time: '单次插入 O(log n)，其中旋转本身只需 O(1) 次指针修改',
    space: 'O(log n)，递归栈深度等于树高',
  },
  sections: [
    {
      title: '失衡的四种形态',
      body: '把离插入点最近、且平衡因子绝对值大于 1 的结点记作 p。若新结点插在 p 的左孩子的左子树，是 LL 型；插在右孩子的右子树是 RR 型；插在左孩子的右子树是 LR 型；插在右孩子的左子树是 RL 型。',
    },
    {
      title: '旋转规则',
      body: 'LL 型对 p 右旋一次，RR 型对 p 左旋一次；LR 型先对 p 的左孩子左旋、再对 p 右旋；RL 型先对 p 的右孩子右旋、再对 p 左旋。旋转只改三条指针，代价是 O(1)，而且旋转后子树高度回到插入前，所以整棵树仍然平衡。',
    },
    {
      title: '易错点',
      body: '旋转顺序不能颠倒，LR 先右旋会得到更歪的树；右旋后要返回新的子树根并接回父结点；判断类型必须用“插入值与该孩子的大小关系”，不能只看平衡因子符号。',
    },
  ],
  oj: [],
  related: ['tree/bst-insert', 'tree/bst-delete'],
  chapter: 'bst-avl',
  status: 'ready',
});
