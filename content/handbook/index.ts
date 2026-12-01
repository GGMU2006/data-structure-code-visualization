/**
 * 手册章节元数据 + Markdown 正文加载。
 *
 * 正文文件放在 `content/handbook/<slug>.md`，构建期通过 `?raw` 内联；
 * 正文中可以使用：
 *   [看动画](algo:sort/quick)      → 跳转到算法详情页
 *   [相关章节](handbook:sort)      → 跳转到手册章节
 *   https://...                   → 用系统浏览器打开
 */

export interface HandbookChapter {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  /** 关联算法 id，供“看动画”深链 */
  algorithms: string[];
}

export const CHAPTERS: HandbookChapter[] = [
  {
    slug: 'intro',
    title: '如何用星码学习',
    summary: '三条学习路径：看懂动画、改输入做实验、用编辑器验证自己的代码。',
    minutes: 5,
    algorithms: [],
  },
  {
    slug: 'complexity',
    title: '复杂度速查',
    summary: '常见数据结构与算法的时间/空间复杂度对照表，以及估算技巧。',
    minutes: 8,
    algorithms: [],
  },
  {
    slug: 'linear',
    title: '线性表',
    summary: '顺序表与链表的存储差异、插入删除的指针操作、带头结点的意义。',
    minutes: 18,
    algorithms: ['linear/sequence-insert', 'linear/singly-tail', 'linear/reverse'],
  },
  {
    slug: 'stack-queue',
    title: '栈与队列',
    summary: '顺序/链式实现、循环队列的取模、表达式求值与括号匹配。',
    minutes: 16,
    algorithms: ['stack-queue/circular-queue', 'stack-queue/bracket-match'],
  },
  {
    slug: 'array-string',
    title: '数组与串',
    summary: '行优先地址计算、压缩存储、KMP 的 next 数组与匹配过程。',
    minutes: 20,
    algorithms: ['array-string/kmp', 'array-string/symmetric-matrix'],
  },
  {
    slug: 'tree',
    title: '树与二叉树',
    summary: '链式存储、四种遍历、递归调用栈的走向、哈夫曼与线索二叉树。',
    minutes: 22,
    algorithms: ['tree/preorder', 'tree/level-order', 'tree/huffman'],
  },
  {
    slug: 'bst-avl',
    title: '二叉排序树与 AVL',
    summary: '查找/插入/删除的指针改动，四种旋转的操作与平衡因子变化。',
    minutes: 20,
    algorithms: ['tree/bst-insert', 'tree/avl-rotate'],
  },
  {
    slug: 'graph',
    title: '图',
    summary: '邻接矩阵与邻接表、BFS/DFS、最小生成树与最短路径、拓扑排序。',
    minutes: 28,
    algorithms: ['graph/bfs', 'graph/dijkstra', 'graph/topological-sort'],
  },
  {
    slug: 'search',
    title: '查找与哈希',
    summary: '哨兵、折半查找判定树、拉链法与开放定址的探测序列。',
    minutes: 14,
    algorithms: ['search/binary-search', 'search/hash-chaining'],
  },
  {
    slug: 'sort',
    title: '排序',
    summary: '从插入到基数：每一趟的数组状态、交换次数与稳定性来源。',
    minutes: 24,
    algorithms: ['sort/quick', 'sort/heap', 'sort/merge'],
  },
  {
    slug: 'dp',
    title: '动态规划',
    summary: '状态定义五步法、背包与序列 DP、区间 DP 的填表顺序。',
    minutes: 30,
    algorithms: ['dp/knapsack-01', 'dp/lcs', 'dp/edit-distance'],
  },
  {
    slug: 'greedy',
    title: '贪心',
    summary: '排序键的选择、交换论证与反例：贪心什么时候是对的。',
    minutes: 20,
    algorithms: ['greedy/activity-select', 'greedy/gas-station'],
  },
  {
    slug: 'backtracking',
    title: '回溯与剪枝',
    summary: '决策树、选择与撤销、可行性剪枝与最优性剪枝。',
    minutes: 18,
    algorithms: ['backtracking/n-queens', 'backtracking/permutations'],
  },
  {
    slug: 'exam',
    title: '408 高频考点与刷题路线',
    summary: '按章节梳理常考结论，配套动画与 OJ 题目的复习顺序。',
    minutes: 16,
    algorithms: [],
  },
];

export const CHAPTER_MAP = new Map(CHAPTERS.map((chapter) => [chapter.slug, chapter]));

const BODIES = import.meta.glob<string>('./*.md', { eager: true, query: '?raw', import: 'default' }) as Record<
  string,
  string
>;

export function chapterBody(slug: string): string | undefined {
  return BODIES[`./${slug}.md`];
}

export function hasChapterBody(slug: string): boolean {
  return Boolean(chapterBody(slug));
}
