import type { Category } from './types';

/** 11 个板块：7 个 408 核心 + 4 个新增专题 */
export const CATEGORIES: Category[] = [
  {
    id: 'linear',
    name: '线性表',
    en: 'LINEAR LIST',
    accent: 'cyan',
    planned: 12,
    description: '顺序表与链表：存储、插入、删除、反转与静态链表',
  },
  {
    id: 'stack-queue',
    name: '栈与队列',
    en: 'STACK & QUEUE',
    accent: 'violet',
    planned: 9,
    description: '顺序栈、链栈、循环队列、表达式求值、单调栈',
  },
  {
    id: 'array-string',
    name: '数组与串',
    en: 'ARRAY & STRING',
    accent: 'cyan',
    planned: 8,
    description: '多维数组地址、矩阵转置、压缩存储、稀疏矩阵与 KMP',
  },
  {
    id: 'tree',
    name: '树结构',
    en: 'TREE',
    accent: 'violet',
    planned: 10,
    description: '二叉树遍历、BST、AVL、哈夫曼树与线索二叉树',
  },
  {
    id: 'graph',
    name: '图结构',
    en: 'GRAPH',
    accent: 'cyan',
    planned: 15,
    description: '邻接矩阵/表、BFS/DFS、最小生成树、最短路、拓扑与关键路径',
  },
  {
    id: 'search',
    name: '查找',
    en: 'SEARCH',
    accent: 'violet',
    planned: 4,
    description: '哨兵顺序查找、折半查找、哈希拉链与开放定址',
  },
  {
    id: 'sort',
    name: '排序',
    en: 'SORTING',
    accent: 'cyan',
    planned: 11,
    description: '插入/希尔/冒泡/快速/选择/堆/归并/基数/计数排序与逆序对',
  },
  {
    id: 'dp',
    name: '动态规划',
    en: 'DYNAMIC PROGRAMMING',
    accent: 'amber',
    planned: 14,
    description: '状态设计、转移方程与表格填充：背包、LIS/LCS、编辑距离、区间 DP',
  },
  {
    id: 'greedy',
    name: '贪心',
    en: 'GREEDY',
    accent: 'amber',
    planned: 8,
    description: '排序键与选择顺序：活动选择、区间覆盖、分数背包、贪心反例',
  },
  {
    id: 'backtracking',
    name: '回溯',
    en: 'BACKTRACKING',
    accent: 'amber',
    planned: 4,
    description: '决策树与剪枝：全排列、组合总和、N 皇后、子集',
  },
  {
    id: 'advanced',
    name: '进阶',
    en: 'ADVANCED',
    accent: 'amber',
    planned: 3,
    description: '滑动窗口、双指针、二分答案等常用技巧',
  },
];

export const CATEGORY_MAP = new Map(CATEGORIES.map((category) => [category.id, category]));

export function categoryName(id: string): string {
  return CATEGORY_MAP.get(id as Category['id'])?.name ?? id;
}
