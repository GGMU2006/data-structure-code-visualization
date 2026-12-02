import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'backtracking/combination-sum',
  title: '组合总和',
  category: 'backtracking',
  subtitle: '排序后按起点枚举，超过剩余金额就剪枝，允许重复选同一数。',
  difficulty: 2,
  tags: ['回溯', '组合', '剪枝'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式：第一行 n 与目标和 target，第二行 n 个互不相同的候选数',
    presets: [
      { name: '候选 2 3 6 7，目标 7', text: '4 7\n2 3 6 7' },
      { name: '候选 2 3 4，目标 6', text: '3 6\n2 3 4' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '2 2 3\n7',
  complexity: { time: 'O(n^(target/min))（指数级，剪枝后大幅减少）', space: 'O(target / min)' },
  sections: [
    {
      title: '决策树与去重',
      body: '每层从 start 开始枚举候选，选完 cand[i] 后下一层仍从 i 开始（允许重复使用同一个数），这样 [2,2,3] 只会出现一次。答案表 ans 记录搜索到的组合：当 remain == 0 时把当前 path 拷进 ans，并把组合长度存到 ansLen。start 参数是去重的关键——它保证组合内下标不下降，不会生成 3,2,2 这类重复排列。',
    },
    {
      title: '剪枝与撤销',
      body: '候选已升序排序，若 cand[i] > remain，那么从 i 开始的所有候选都装不下，直接 break 整段剪枝（面板把它标成剪枝）。选择时写 path[depth] = cand[i]，递归返回后把 path[depth] 清 0，这就是“撤销”；由于每次覆盖写，撤销的目的是让人看到状态回退，同时保证残留值不会混进别的分支。',
    },
    {
      title: '易错点',
      body: '如果下一层的 start 写成 i + 1，就退化成“每个数只能用一次”的组合总和 II；如果忘了排序，cand[i] > remain 时不能 break 只能 continue，剪枝会失效。空组合（remain 为 0 且 depth 为 0）在本题不会出现，因为 target > 0。',
    },
  ],
  oj: ['lc-39'],
  related: ['backtracking/permutations', 'backtracking/subsets'],
  chapter: 'backtracking',
  status: 'ready',
});
