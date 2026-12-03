import type { CategoryId, Difficulty } from './types';

export interface PlannedAlgorithm {
  id: string;
  title: string;
  category: CategoryId;
  difficulty: Difficulty;
  tags?: string[];
}

/**
 * 90 条算法的权威清单（内容建设进度以它为准）。
 * 已上线条目在 `content/algorithms/<分类>/<短名>/meta.ts` 中声明，id 必须与这里一致。
 */
export const PLANNED: PlannedAlgorithm[] = [
  // ── 线性表（12） ─────────────────────────────────────────────
  { id: 'linear/sequence-traverse', title: '顺序表-存储与遍历', category: 'linear', difficulty: 1, tags: ['数组', '遍历'] },
  { id: 'linear/sequence-insert', title: '顺序表-插入', category: 'linear', difficulty: 1, tags: ['数组', '移动元素'] },
  { id: 'linear/sequence-delete', title: '顺序表-删除', category: 'linear', difficulty: 1, tags: ['数组', '移动元素'] },
  { id: 'linear/sequence-search', title: '顺序表-按值查找', category: 'linear', difficulty: 1, tags: ['数组', '查找'] },
  { id: 'linear/singly-tail', title: '单链表-尾插法建表', category: 'linear', difficulty: 2, tags: ['链表', '指针'] },
  { id: 'linear/singly-head', title: '单链表-头插法（带头结点）', category: 'linear', difficulty: 2, tags: ['链表', '指针'] },
  { id: 'linear/singly-insert', title: '单链表-按位插入', category: 'linear', difficulty: 2, tags: ['链表', '指针'] },
  { id: 'linear/singly-delete', title: '单链表-删除结点', category: 'linear', difficulty: 2, tags: ['链表', '指针'] },
  { id: 'linear/reverse', title: '单链表-就地反转', category: 'linear', difficulty: 2, tags: ['链表', '指针'] },
  { id: 'linear/doubly-insert', title: '双链表-插入与删除', category: 'linear', difficulty: 2, tags: ['链表', '指针'] },
  { id: 'linear/circular-josephus', title: '循环链表-约瑟夫环', category: 'linear', difficulty: 2, tags: ['循环链表', '指针'] },
  { id: 'linear/static-list', title: '静态链表', category: 'linear', difficulty: 2, tags: ['数组', '游标'] },

  // ── 栈与队列（9） ────────────────────────────────────────────
  { id: 'stack-queue/stack-sequence', title: '顺序栈', category: 'stack-queue', difficulty: 1, tags: ['栈', '数组'] },
  { id: 'stack-queue/stack-link', title: '链栈', category: 'stack-queue', difficulty: 2, tags: ['栈', '链表'] },
  { id: 'stack-queue/circular-queue', title: '循环队列', category: 'stack-queue', difficulty: 2, tags: ['队列', '取模'] },
  { id: 'stack-queue/queue-link', title: '链队列', category: 'stack-queue', difficulty: 2, tags: ['队列', '链表'] },
  { id: 'stack-queue/bracket-match', title: '栈-括号匹配', category: 'stack-queue', difficulty: 1, tags: ['栈', '字符串'] },
  { id: 'stack-queue/infix-to-postfix', title: '中缀表达式转后缀', category: 'stack-queue', difficulty: 3, tags: ['栈', '表达式'] },
  { id: 'stack-queue/postfix-eval', title: '后缀表达式求值', category: 'stack-queue', difficulty: 2, tags: ['栈', '表达式'] },
  { id: 'stack-queue/deque', title: '双端队列', category: 'stack-queue', difficulty: 2, tags: ['队列'] },
  { id: 'stack-queue/monotonic-stack', title: '单调栈-下一个更大元素', category: 'stack-queue', difficulty: 2, tags: ['栈', '单调栈'] },

  // ── 数组与串（7） ────────────────────────────────────────────
  { id: 'array-string/array-address', title: '二维数组-行优先地址计算', category: 'array-string', difficulty: 1, tags: ['数组', '地址'] },
  { id: 'array-string/matrix-transpose', title: '矩阵转置', category: 'array-string', difficulty: 1, tags: ['二维数组', '矩阵', '下标映射'] },
  { id: 'array-string/symmetric-matrix', title: '对称矩阵压缩存储', category: 'array-string', difficulty: 2, tags: ['矩阵', '压缩'] },
  { id: 'array-string/triangular-matrix', title: '三角矩阵压缩存储', category: 'array-string', difficulty: 2, tags: ['矩阵', '压缩'] },
  { id: 'array-string/tridiagonal-matrix', title: '三对角矩阵压缩存储', category: 'array-string', difficulty: 3, tags: ['矩阵', '压缩'] },
  { id: 'array-string/sparse-triplet', title: '稀疏矩阵-三元组', category: 'array-string', difficulty: 2, tags: ['矩阵', '三元组'] },
  { id: 'array-string/naive-match', title: '朴素模式匹配', category: 'array-string', difficulty: 1, tags: ['字符串', '匹配'] },
  { id: 'array-string/kmp', title: 'KMP 算法', category: 'array-string', difficulty: 3, tags: ['字符串', 'next 数组'] },

  // ── 树（10） ─────────────────────────────────────────────────
  { id: 'tree/preorder', title: '二叉树-前序遍历', category: 'tree', difficulty: 1, tags: ['二叉树', '递归'] },
  { id: 'tree/inorder', title: '二叉树-中序遍历', category: 'tree', difficulty: 1, tags: ['二叉树', '递归'] },
  { id: 'tree/postorder', title: '二叉树-后序遍历', category: 'tree', difficulty: 1, tags: ['二叉树', '递归'] },
  { id: 'tree/level-order', title: '二叉树-层序遍历', category: 'tree', difficulty: 2, tags: ['二叉树', '队列'] },
  { id: 'tree/bst-insert', title: '二叉排序树-插入', category: 'tree', difficulty: 2, tags: ['BST', '指针'] },
  { id: 'tree/bst-search', title: '二叉排序树-查找', category: 'tree', difficulty: 2, tags: ['BST', '查找'] },
  { id: 'tree/bst-delete', title: '二叉排序树-删除', category: 'tree', difficulty: 3, tags: ['BST', '指针'] },
  { id: 'tree/avl-rotate', title: 'AVL-四种旋转', category: 'tree', difficulty: 3, tags: ['AVL', '旋转'] },
  { id: 'tree/huffman', title: '哈夫曼树-构建与编码', category: 'tree', difficulty: 3, tags: ['哈夫曼', '贪心'] },
  { id: 'tree/threaded', title: '线索二叉树-中序线索化', category: 'tree', difficulty: 2, tags: ['二叉树', '线索'] },

  // ── 图（12） ─────────────────────────────────────────────────
  { id: 'graph/adj-matrix', title: '邻接矩阵存储', category: 'graph', difficulty: 1, tags: ['图', '矩阵'] },
  { id: 'graph/adj-list', title: '邻接表存储', category: 'graph', difficulty: 2, tags: ['图', '链表'] },
  { id: 'graph/bfs', title: '广度优先搜索 BFS', category: 'graph', difficulty: 2, tags: ['图', '队列'] },
  { id: 'graph/dfs', title: '深度优先搜索 DFS', category: 'graph', difficulty: 2, tags: ['图', '递归'] },
  { id: 'graph/topological-sort', title: '拓扑排序', category: 'graph', difficulty: 2, tags: ['有向图', '入度'] },
  { id: 'graph/prim', title: 'Prim 最小生成树', category: 'graph', difficulty: 3, tags: ['最小生成树'] },
  { id: 'graph/kruskal', title: 'Kruskal 最小生成树', category: 'graph', difficulty: 3, tags: ['最小生成树', '并查集'] },
  { id: 'graph/dijkstra', title: 'Dijkstra 最短路', category: 'graph', difficulty: 3, tags: ['最短路'] },
  { id: 'graph/floyd', title: 'Floyd 最短路', category: 'graph', difficulty: 3, tags: ['最短路', '动态规划'] },
  { id: 'graph/bellman-ford', title: 'Bellman-Ford 最短路', category: 'graph', difficulty: 3, tags: ['最短路', '负权'] },
  { id: 'graph/critical-path', title: '关键路径 AOE', category: 'graph', difficulty: 3, tags: ['AOE', '拓扑'] },
  { id: 'graph/max-flow', title: 'Edmonds-Karp 最大流', category: 'graph', difficulty: 3, tags: ['网络流', 'BFS'] },
  { id: 'graph/bipartite-match', title: '二分图最大匹配（匈牙利）', category: 'graph', difficulty: 3, tags: ['二分图', '增广路'] },
  { id: 'graph/euler-circuit', title: 'Hierholzer 欧拉回路', category: 'graph', difficulty: 3, tags: ['欧拉回路', '栈'] },
  { id: 'graph/union-find', title: '并查集', category: 'graph', difficulty: 2, tags: ['并查集', '路径压缩'] },

  // ── 查找（4） ────────────────────────────────────────────────
  { id: 'search/linear-sentinel', title: '顺序查找-哨兵', category: 'search', difficulty: 1, tags: ['查找', '哨兵'] },
  { id: 'search/binary-search', title: '折半查找', category: 'search', difficulty: 1, tags: ['查找', '二分'] },
  { id: 'search/hash-chaining', title: '哈希表-拉链法', category: 'search', difficulty: 2, tags: ['哈希', '链表'] },
  { id: 'search/hash-open-address', title: '哈希表-开放定址', category: 'search', difficulty: 3, tags: ['哈希', '探测'] },

  // ── 排序（9） ────────────────────────────────────────────────
  { id: 'sort/insert', title: '直接插入排序', category: 'sort', difficulty: 1, tags: ['排序', '插入'] },
  { id: 'sort/binary-insert', title: '折半插入排序', category: 'sort', difficulty: 2, tags: ['排序', '二分'] },
  { id: 'sort/shell', title: '希尔排序', category: 'sort', difficulty: 2, tags: ['排序', '增量'] },
  { id: 'sort/bubble', title: '冒泡排序（优化版）', category: 'sort', difficulty: 1, tags: ['排序', '交换'] },
  { id: 'sort/quick', title: '快速排序', category: 'sort', difficulty: 2, tags: ['排序', '分治'] },
  { id: 'sort/select', title: '简单选择排序', category: 'sort', difficulty: 1, tags: ['排序', '选择'] },
  { id: 'sort/heap', title: '堆排序', category: 'sort', difficulty: 3, tags: ['排序', '堆'] },
  { id: 'sort/merge', title: '归并排序', category: 'sort', difficulty: 2, tags: ['排序', '分治'] },
  { id: 'sort/radix', title: '基数排序', category: 'sort', difficulty: 2, tags: ['排序', '桶'] },
  { id: 'sort/count', title: '计数排序', category: 'sort', difficulty: 2, tags: ['非比较排序', '计数', '稳定'] },
  { id: 'sort/inversion', title: '归并排序求逆序对', category: 'sort', difficulty: 2, tags: ['归并排序', '逆序对', '分治'] },

  // ── 动态规划（12） ───────────────────────────────────────────
  { id: 'dp/climb-stairs', title: '爬楼梯', category: 'dp', difficulty: 1, tags: ['DP', 'LeetCode 70'] },
  { id: 'dp/house-robber', title: '打家劫舍', category: 'dp', difficulty: 1, tags: ['DP', 'LeetCode 198'] },
  { id: 'dp/max-subarray', title: '最大子数组和', category: 'dp', difficulty: 1, tags: ['DP', 'LeetCode 53'] },
  { id: 'dp/lis', title: '最长递增子序列', category: 'dp', difficulty: 2, tags: ['DP', 'LeetCode 300'] },
  { id: 'dp/lcs', title: '最长公共子序列', category: 'dp', difficulty: 2, tags: ['DP', 'LeetCode 1143'] },
  { id: 'dp/knapsack-01', title: '0/1 背包', category: 'dp', difficulty: 2, tags: ['DP', '洛谷 P1048'] },
  { id: 'dp/knapsack-full', title: '完全背包', category: 'dp', difficulty: 2, tags: ['DP', '洛谷 P1616'] },
  { id: 'dp/coin-change', title: '零钱兑换', category: 'dp', difficulty: 2, tags: ['DP', 'LeetCode 322'] },
  { id: 'dp/edit-distance', title: '编辑距离', category: 'dp', difficulty: 3, tags: ['DP', 'LeetCode 72'] },
  { id: 'dp/unique-paths', title: '不同路径', category: 'dp', difficulty: 2, tags: ['DP', 'LeetCode 62'] },
  { id: 'dp/stock-once', title: '买卖股票的最佳时机', category: 'dp', difficulty: 1, tags: ['DP', 'LeetCode 121'] },
  { id: 'dp/stone-merge', title: '石子合并（区间 DP）', category: 'dp', difficulty: 3, tags: ['区间 DP', '洛谷 P1880'] },
  { id: 'dp/matrix-chain', title: '矩阵链乘（区间 DP）', category: 'dp', difficulty: 3, tags: ['区间 DP', '矩阵链'] },
  { id: 'dp/optimal-bst', title: '最优二叉搜索树（期望代价）', category: 'dp', difficulty: 3, tags: ['区间 DP', '最优 BST'] },

  // ── 贪心（8） ────────────────────────────────────────────────
  { id: 'greedy/activity-select', title: '活动选择（线段覆盖）', category: 'greedy', difficulty: 1, tags: ['贪心', '洛谷 P1803'] },
  { id: 'greedy/min-arrows', title: '用最少箭数引爆气球', category: 'greedy', difficulty: 2, tags: ['贪心', 'LeetCode 452'] },
  { id: 'greedy/fractional-knapsack', title: '分数背包', category: 'greedy', difficulty: 2, tags: ['贪心', '洛谷 P2240'] },
  { id: 'greedy/candy', title: '分发糖果', category: 'greedy', difficulty: 3, tags: ['贪心', 'LeetCode 135'] },
  { id: 'greedy/jump-game', title: '跳跃游戏', category: 'greedy', difficulty: 2, tags: ['贪心', 'LeetCode 55'] },
  { id: 'greedy/gas-station', title: '加油站', category: 'greedy', difficulty: 2, tags: ['贪心', 'LeetCode 134'] },
  { id: 'greedy/coin-counterexample', title: '纸币找零（贪心反例）', category: 'greedy', difficulty: 2, tags: ['贪心', '反例'] },
  { id: 'greedy/merge-fruit', title: '合并果子', category: 'greedy', difficulty: 2, tags: ['贪心', '堆', '洛谷 P1090'] },

  // ── 回溯（4） ────────────────────────────────────────────────
  { id: 'backtracking/permutations', title: '全排列', category: 'backtracking', difficulty: 2, tags: ['回溯', 'LeetCode 46'] },
  { id: 'backtracking/combination-sum', title: '组合总和', category: 'backtracking', difficulty: 2, tags: ['回溯', 'LeetCode 39'] },
  { id: 'backtracking/n-queens', title: 'N 皇后', category: 'backtracking', difficulty: 3, tags: ['回溯', '剪枝', 'LeetCode 51'] },
  { id: 'backtracking/subsets', title: '子集枚举', category: 'backtracking', difficulty: 2, tags: ['回溯', 'LeetCode 78'] },

  // ── 进阶（3） ────────────────────────────────────────────────
  { id: 'advanced/sliding-window', title: '滑动窗口-无重复最长子串', category: 'advanced', difficulty: 2, tags: ['滑动窗口', 'LeetCode 3'] },
  { id: 'advanced/two-pointers', title: '三数之和', category: 'advanced', difficulty: 3, tags: ['双指针', 'LeetCode 15'] },
  { id: 'advanced/binary-answer', title: '二分答案-爱吃香蕉的珂珂', category: 'advanced', difficulty: 3, tags: ['二分答案', 'LeetCode 875'] },
];

export const PLANNED_MAP = new Map(PLANNED.map((item) => [item.id, item]));

export const PLANNED_TOTAL = PLANNED.length;
