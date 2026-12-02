/** 讲义知识点 → 现有动画/题库的自动关联。 */

import type { Lecture } from '@content/lectures/types';
import type { AlgorithmMeta } from '@content/catalog/types';
import { ALGORITHMS } from '@content/catalog/registry';
import { problemsForAlgorithm } from '@content/problems/links';
import { PROBLEM_MAP } from '@content/problems/index';
import type { ProblemEntry } from '@content/problems/types';

interface Rule {
  pattern: RegExp;
  ids: string[];
}

const RULES: Rule[] = [
  { pattern: /线性表|顺序表|顺序存储|链表|单链表|双链表|静态链表/, ids: ['linear/sequence-insert', 'linear/singly-tail', 'linear/reverse', 'linear/doubly-insert'] },
  { pattern: /栈|后缀|中缀|括号匹配|表达式求值/, ids: ['stack-queue/bracket-match', 'stack-queue/infix-to-postfix', 'stack-queue/postfix-eval'] },
  { pattern: /队列|循环队列|双端队列/, ids: ['stack-queue/circular-queue', 'stack-queue/queue-link', 'stack-queue/deque'] },
  { pattern: /串|字符串|KMP|模式匹配/, ids: ['array-string/kmp', 'array-string/naive-match'] },
  { pattern: /树|二叉树|遍历|前序|中序|后序|层序/, ids: ['tree/preorder', 'tree/inorder', 'tree/postorder', 'tree/level-order'] },
  { pattern: /Huffman|哈夫曼|最优前缀码/, ids: ['tree/huffman'] },
  { pattern: /二叉排序|二叉搜索|BST|AVL|平衡二叉树/, ids: ['tree/bst-insert', 'tree/bst-search', 'tree/avl-rotate'] },
  { pattern: /并查集|不相交集合|Union.Find|union-find/i, ids: ['graph/union-find'] },
  { pattern: /图|BFS|DFS|广度优先|深度优先|邻接/, ids: ['graph/bfs', 'graph/dfs', 'graph/adj-matrix', 'graph/adj-list'] },
  { pattern: /拓扑/, ids: ['graph/topological-sort'] },
  { pattern: /最小生成树|Prim|Kruskal/i, ids: ['graph/prim', 'graph/kruskal'] },
  { pattern: /Dijkstra|单源最短路径|Bellman|Ford/i, ids: ['graph/dijkstra', 'graph/bellman-ford'] },
  { pattern: /Floyd|Warshall|所有结点对|全源最短/, ids: ['graph/floyd'] },
  { pattern: /关键路径|AOE|AOV/, ids: ['graph/critical-path'] },
  { pattern: /差分约束/, ids: ['graph/bellman-ford'] },
  { pattern: /最大流|增广路|Edmonds|Dinic|Ford.Fulkerson/i, ids: ['graph/max-flow'] },
  { pattern: /二分图|最大匹配|匈牙利|Hungarian/i, ids: ['graph/bipartite-match'] },
  { pattern: /欧拉回路|欧拉路径|Euler/i, ids: ['graph/euler-circuit'] },
  { pattern: /矩阵链/, ids: ['dp/matrix-chain'] },
  { pattern: /最优二叉搜索树/, ids: ['dp/optimal-bst'] },
  { pattern: /快速排序|Quicksort/i, ids: ['sort/quick'] },
  { pattern: /归并排序|Merge\s*Sort/i, ids: ['sort/merge'] },
  { pattern: /堆排序|Heapsort/i, ids: ['sort/heap'] },
  { pattern: /冒泡/, ids: ['sort/bubble'] },
  { pattern: /插入排序/, ids: ['sort/insert'] },
  { pattern: /选择排序/, ids: ['sort/select'] },
  { pattern: /希尔排序/, ids: ['sort/shell'] },
  { pattern: /计数排序|基数排序|桶排序|线性时间排序/, ids: ['sort/radix'] },
  { pattern: /折半查找|二分查找/, ids: ['search/binary-search'] },
  { pattern: /哈希|散列|Hash/i, ids: ['search/hash-chaining', 'search/hash-open-address'] },
  { pattern: /动态规划|DP|钢条切割|矩阵链|公共子序列|最优二叉搜索树/, ids: ['dp/lcs', 'dp/knapsack-01', 'dp/stone-merge', 'dp/edit-distance'] },
  { pattern: /活动选择|贪心/, ids: ['greedy/activity-select', 'greedy/fractional-knapsack', 'greedy/merge-fruit'] },
  { pattern: /最大子段和|最大子数组/, ids: ['dp/max-subarray'] },
  { pattern: /回溯|N\s*皇后|子集|全排列/, ids: ['backtracking/n-queens', 'backtracking/permutations', 'backtracking/subsets'] },
];

const MISSING_HINTS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /线性规划|单纯形/i, label: '线性规划与单纯形' },
  { pattern: /NP|近似算法|支持向量机|SVM/i, label: 'NP 完全性 / 近似算法 / SVM' },
  { pattern: /数论|模运算|欧几里得|素数/i, label: '数论入门' },
  { pattern: /摊还|斐波那契堆|Fibonacci\s*Heap/i, label: '摊还分析与斐波那契堆' },
];

export interface LectureLinks {
  algorithms: AlgorithmMeta[];
  problems: ReturnType<typeof problemsForAlgorithm>;
  missing: string[];
}

const PROGRAMMING_LINKS: Record<string, string[]> = {
  'prog-ch3-control-flow': ['search/binary-search'],
  'prog-ch4-array-string': ['search/binary-search', 'sort/bubble', 'sort/select', 'array-string/kmp'],
};

const DS_LINKS: Record<string, string[]> = {
  'ds-linear': ['linear/sequence-insert', 'linear/singly-tail', 'linear/reverse', 'linear/doubly-insert'],
  'ds-stack-queue': ['stack-queue/bracket-match', 'stack-queue/infix-to-postfix', 'stack-queue/postfix-eval', 'stack-queue/circular-queue', 'stack-queue/queue-link'],
  'ds-string': ['array-string/kmp', 'array-string/naive-match'],
  'ds-tree': ['tree/preorder', 'tree/inorder', 'tree/postorder', 'tree/level-order', 'tree/bst-insert', 'tree/bst-search', 'tree/avl-rotate'],
  'ds-disset': ['graph/union-find'],
  'ds-graph': ['graph/bfs', 'graph/dfs', 'graph/adj-matrix', 'graph/adj-list', 'graph/topological-sort'],
  'ds-prim': ['graph/prim', 'graph/kruskal'],
  'ds-dijkstra': ['graph/dijkstra'],
  'ds-euler': ['graph/euler-circuit'],
};

const SUMMER_LINKS: Record<string, string[]> = {
  'summer-sort': ['sort/quick', 'sort/merge', 'sort/insert'],
  'summer-string': ['array-string/kmp', 'array-string/naive-match'],
  'summer-dp': ['dp/knapsack-01', 'dp/climb-stairs'],
};

/** 讲义 → ECNU OJ 题目的显式推荐（比关键词匹配更可靠）。 */
const CURATED_PROBLEMS: Record<string, string[]> = {
  'prog-ch1-intro': ['eoj728-1001', 'eoj728-1002', 'eoj728-1005'],
  'prog-ch2-types': ['eoj728-1018', 'eoj728-1020', 'eoj728-1021', 'eoj728-1024'],
  'prog-ch5-functions': ['eoj728-1046', 'eoj728-1049', 'eoj728-1065'],
  'prog-ch6-pointers': ['eoj728-1046', 'eoj728-1049', 'eoj728-1065'],
  'prog-ch7-class-object': ['eoj728-1059', 'eoj728-1066', 'eoj728-1068'],
  'prog-ch8-operator-overload': ['eoj728-1060', 'eoj728-1062', 'eoj728-1067'],
  'prog-ch9-inheritance': ['eoj728-1059', 'eoj728-1066', 'eoj728-1068'],
  'prog-ch10-templates': ['eoj728-1067', 'eoj728-1068'],
  'ds-linear': ['eoj728-1039', 'eoj728-1047'],
  'ds-stack-queue': ['eoj-3213', 'eoj-1292', 'eoj-3171'],
  'ds-string': ['eoj728-1046', 'eoj728-1049', 'eoj-3415', 'eoj-1759'],
  'ds-tree': ['eoj728-1044', 'eoj-4900'],
  'ds-disset': ['eoj1040-a', 'eoj1040-g', 'eoj-1816'],
  'ds-graph': ['eoj-1816', 'eoj-1817', 'eoj-2024'],
  'ds-prim': ['eoj-2067', 'eoj-3247'],
  'ds-dijkstra': ['eoj-1817'],
  'ds-euler': ['eoj-1816'],
  'algo-p1-1-algorithm-basics': ['eoj1040-c', 'eoj1040-e'],
  'algo-p2-3-asymptotic': ['eoj1040-c', 'eoj1040-e'],
  'algo-p13-linear-programming': ['eoj-3247', 'eoj1040-c'],
  'algo-p17-number-theory': ['eoj728-1048', 'eoj728-1045', 'eoj728-1033'],
  'summer-io': ['eoj728-1001', 'eoj728-1002', 'eoj728-1005', 'eoj728-1015'],
  'summer-base': ['eoj728-1018', 'eoj728-1020', 'eoj728-1021', 'eoj728-1024'],
  'summer-sort': ['eoj728-1060', 'eoj728-1061', 'eoj728-1062', 'eoj728-1067', 'eoj728-1068'],
  'summer-string': ['eoj728-1046', 'eoj728-1049'],
  'summer-bigint': ['eoj728-1025', 'eoj728-1054', 'eoj728-1057'],
  'summer-set': ['eoj728-1034'],
  'summer-dp': ['eoj728-1032', 'eoj728-1052', 'eoj728-1063'],
  'summer-project': ['eoj728-1068'],
};

export function linksForLecture(lecture: Lecture): LectureLinks {
  const text = [
    lecture.title,
    lecture.summary,
    ...lecture.points.flatMap((point) => [point.title, point.summary]),
    ...lecture.examples.flatMap((example) => [example.title, example.description]),
  ].join(' ');

  const ids = new Set<string>();
  if (lecture.course === 'prog') {
    for (const id of PROGRAMMING_LINKS[lecture.id] ?? []) {
      if (ALGORITHMS.some((meta) => meta.id === id)) ids.add(id);
    }
  } else if (lecture.course === 'ds' && DS_LINKS[lecture.id]) {
    for (const id of DS_LINKS[lecture.id]) {
      if (ALGORITHMS.some((meta) => meta.id === id)) ids.add(id);
    }
  } else if (lecture.course === 'summer') {
    for (const id of SUMMER_LINKS[lecture.id] ?? []) {
      if (ALGORITHMS.some((meta) => meta.id === id)) ids.add(id);
    }
  } else {
    for (const rule of RULES) {
      if (!rule.pattern.test(text)) continue;
      for (const id of rule.ids) if (ALGORITHMS.some((meta) => meta.id === id)) ids.add(id);
    }
  }

  const algorithms = ALGORITHMS.filter((meta) => ids.has(meta.id));
  const problemMap = new Map<string, ProblemEntry>();
  for (const meta of algorithms) for (const problem of problemsForAlgorithm(meta)) problemMap.set(problem.id, problem);
  for (const problemId of CURATED_PROBLEMS[lecture.id] ?? []) {
    const problem = PROBLEM_MAP.get(problemId);
    if (problem) problemMap.set(problem.id, problem);
  }

  const missing: string[] = [];
  for (const hint of MISSING_HINTS) if (hint.pattern.test(text)) missing.push(hint.label);
  if (algorithms.length === 0 && missing.length === 0) missing.push('该讲义的动画尚未覆盖');

  return { algorithms, problems: [...problemMap.values()], missing };
}
