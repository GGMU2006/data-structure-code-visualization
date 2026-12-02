/** 纯知识点专题：每个专题只讲概念 + 动画，不展示代码。 */

import type { CategoryId } from '../catalog/types';

export interface ConceptTopic {
  id: string;
  title: string;
  category: CategoryId;
  algorithmId: string;
  summary: string;
  /** 3–5 条关键知识点 */
  points: string[];
  /** 动画阅读提示 */
  watch: string[];
}

export const CONCEPTS: ConceptTopic[] = [
  {
    id: 'array-address',
    title: '数组的存储与地址计算',
    category: 'array-string',
    algorithmId: 'array-string/array-address',
    summary: '数组把元素连续放在内存里，知道首地址和元素大小，就能用一次乘法算出任意下标的地址。',
    points: [
      '一维数组 A[i] 的地址 = 首地址 + i × sizeof(元素)。',
      '二维数组按行优先存放：A[i][j] 的地址 = 首地址 + (i × 列数 + j) × sizeof(元素)。',
      '下标从 0 开始时公式最简洁；从 1 开始时要把基址减掉一个元素。',
      '数组的随机访问是 O(1)，代价是插入/删除需要移动元素。',
    ],
    watch: ['观察下标 i、j 如何一步步变化', '对照地址计算面板，看“基址 + 偏移”的累加'],
  },
  {
    id: 'linked-list',
    title: '链表：用指针串起结点',
    category: 'linear',
    algorithmId: 'linear/singly-tail',
    summary: '链表不要求连续内存，每个结点保存数据和 next 指针，靠指针把散落的结点连成一条逻辑序列。',
    points: [
      '结点 = 数据域 + 指针域；头指针指向第一个结点，尾结点的 next 为 NULL。',
      '尾插法需要 tail 指针，避免每次从头找表尾。',
      '插入/删除只改指针，不需要移动元素；但按下标访问要逐个走，O(n)。',
      '带头结点可以统一空表与非空表的操作，减少边界判断。',
    ],
    watch: ['看 head、tail、p 三个指针分别指向哪', '注意 next 改指向的顺序：先接后继，再断前驱'],
  },
  {
    id: 'stack',
    title: '栈：后进先出',
    category: 'stack-queue',
    algorithmId: 'stack-queue/bracket-match',
    summary: '栈只允许在一端插入和删除，最后进去的元素最先出来，适合处理“最近的、尚未配对”的问题。',
    points: [
      '栈顶指针 top 指向最后一个元素；入栈 top++，出栈 top--。',
      '括号匹配：遇左括号入栈，遇右括号检查栈顶是否同类型。',
      '表达式求值、函数调用、DFS 的“回头路”都依赖栈。',
      '栈的插入/删除都是 O(1)，但只能访问栈顶。',
    ],
    watch: ['看栈顶指针与栈内元素同步变化', '匹配失败时，是栈空还是类型不匹配？'],
  },
  {
    id: 'queue',
    title: '队列：先进先出',
    category: 'stack-queue',
    algorithmId: 'stack-queue/circular-queue',
    summary: '队列在队尾入队、队头出队，先来的先服务，适合排队、层序遍历与 BFS。',
    points: [
      '循环队列用 front、rear 取模，避免数组前部空间浪费。',
      '为了区分队空与队满，通常牺牲一个空位：rear 的下一格是 front 即队满。',
      '队列长度 = (rear − front + MAXSIZE) % MAXSIZE。',
      'BFS 用队列保证按层访问；层序遍历也靠它。',
    ],
    watch: ['看 front / rear 绕过数组末尾回到 0', '注意队满判断与 count 的关系'],
  },
  {
    id: 'tree-traversal',
    title: '二叉树的四种遍历',
    category: 'tree',
    algorithmId: 'tree/preorder',
    summary: '遍历是“按某种顺序访问每个结点一次”。前/中/后序是递归定义的，层序则借助队列逐层访问。',
    points: [
      '前序：根 → 左 → 右；中序：左 → 根 → 右；后序：左 → 右 → 根。',
      '递归遍历的调用栈深度等于树高，最坏 O(n)。',
      '中序 + 前序（或后序）可以唯一确定一棵二叉树。',
      '层序遍历用队列：出队一个结点，把它的左右孩子依次入队。',
    ],
    watch: ['看调用栈如何随递归深入/返回', '对照输出顺序，判断当前在“根/左/右”的哪一步'],
  },
  {
    id: 'bst',
    title: '二叉排序树',
    category: 'tree',
    algorithmId: 'tree/bst-insert',
    summary: 'BST 让左子树全部小于根、右子树全部大于根，查找时每次排除一半左右的子树。',
    points: [
      '查找：比根小往左走，比根大往右走，相等即命中。',
      '插入总在叶子位置发生；删除分“叶子 / 一个孩子 / 两个孩子”三种情况。',
      '中序遍历 BST 得到升序序列。',
      '树越接近单支，查找越退化为 O(n)；平衡树用来避免这一点。',
    ],
    watch: ['看查找路径怎样一层层缩小范围', '删除有两个孩子的结点时，用中序后继替换'],
  },
  {
    id: 'hash',
    title: '哈希表与冲突处理',
    category: 'search',
    algorithmId: 'search/hash-chaining',
    summary: '哈希表用哈希函数把关键字映射到桶，理想情况下一次就能找到；冲突时用拉链或开放定址继续找。',
    points: [
      '装填因子 α = 元素数 / 表长，α 越大冲突越多。',
      '拉链法：每个桶挂一条链表，冲突元素接在链上。',
      '开放定址：冲突后按线性/二次探测找下一个空位。',
      '哈希表平均 O(1)，但需要处理冲突，且不保持有序。',
    ],
    watch: ['看关键字落到哪个桶', '拉链法注意链头/链尾插入顺序'],
  },
  {
    id: 'binary-search',
    title: '折半查找',
    category: 'search',
    algorithmId: 'search/binary-search',
    summary: '在有序表里每次比较中间元素，排除一半区间，查找范围按 2 的幂缩小。',
    points: [
      '循环条件 low ≤ high；mid = low + (high − low) / 2。',
      '目标小于 mid 时 high = mid − 1，大于时 low = mid + 1。',
      '查找长度最多约 log₂n 次，时间复杂度 O(log n)。',
      '表必须有序且支持随机访问；链表不适合折半。',
    ],
    watch: ['看 low / high / mid 三个指针如何夹逼', '命中、失败分别停在哪一步'],
  },
  {
    id: 'sorting',
    title: '排序：比较与交换',
    category: 'sort',
    algorithmId: 'sort/quick',
    summary: '排序把无序序列变成有序序列，不同算法在比较次数、交换次数、额外空间和稳定性上各有取舍。',
    points: [
      '冒泡/插入/选择是 O(n²) 的基础排序，适合小规模或近乎有序。',
      '快速排序选基准、划分、递归，平均 O(n log n)，最坏 O(n²)。',
      '归并排序稳定且最坏 O(n log n)，但需要 O(n) 额外空间。',
      '堆排序原地 O(n log n)，但不稳定；比较排序下界是 Ω(n log n)。',
    ],
    watch: ['看基准元素最后落在哪个位置', '比较/交换次数与区间如何缩小'],
  },
  {
    id: 'graph-traversal',
    title: '图的 BFS 与 DFS',
    category: 'graph',
    algorithmId: 'graph/bfs',
    summary: 'BFS 用队列一圈圈向外扩展，DFS 用栈（或递归）一条路走到黑；两者都靠 visited 避免重复访问。',
    points: [
      'BFS 按层访问，第一次到达某点的路径边数最少（无权图最短路）。',
      'DFS 适合找连通分量、判环、拓扑排序与回溯。',
      '邻接矩阵遍历 O(n²)，邻接表遍历 O(n + m)。',
      'visited 标记的时机决定是否会重复入队/入栈。',
    ],
    watch: ['看队列/栈里结点的进出顺序', 'visited 何时被置为 1'],
  },
  {
    id: 'shortest-path',
    title: '最短路径：Dijkstra',
    category: 'graph',
    algorithmId: 'graph/dijkstra',
    summary: 'Dijkstra 每次选出当前距离最小的未确定顶点，用它松弛邻居，逐步确定源点到所有点的最短路。',
    points: [
      'dist 数组保存源点到各点的当前最短距离，初始为无穷。',
      '每轮选 dist 最小且未确定的点加入“已确定集合”。',
      '用该点的边松弛邻居：dist[v] = min(dist[v], dist[u] + w)。',
      '边权必须非负；负权要用 Bellman-Ford。',
    ],
    watch: ['看 dist 数组哪些格子被更新', 'path 数组记录前驱，最后如何还原路径'],
  },
  {
    id: 'mst',
    title: '最小生成树',
    category: 'graph',
    algorithmId: 'graph/prim',
    summary: '生成树要连通所有顶点且没有环；最小生成树让边权总和最小。Prim 从一点出发不断加最近的边。',
    points: [
      'Prim：维护已选集合，每次选连接集合内外的最小边。',
      'Kruskal：按边权从小到大选边，用并查集判环。',
      'n 个顶点的生成树恰好有 n−1 条边。',
      'Prim 适合稠密图，Kruskal 适合稀疏图。',
    ],
    watch: ['看已选集合如何扩大', '每条被选中的边是否连接了新的顶点'],
  },
  {
    id: 'topological-sort',
    title: '拓扑排序',
    category: 'graph',
    algorithmId: 'graph/topological-sort',
    summary: 'AOV 网中，拓扑排序给出一个线性顺序，使每条有向边的起点都排在终点之前。',
    points: [
      '统计每个顶点的入度，入度为 0 的顶点先入栈/队列。',
      '取出一个顶点输出，把它所有后继的入度减 1。',
      '若输出的顶点数小于 n，说明图中有环。',
      '拓扑序不唯一；不同入栈顺序会得到不同结果。',
    ],
    watch: ['看入度数组如何被减到 0', '栈/队列里同时有多个可选顶点时顺序如何'],
  },
  {
    id: 'string-match',
    title: '字符串匹配：KMP 的 next 与失配回退',
    category: 'array-string',
    algorithmId: 'array-string/kmp',
    summary: '暴力匹配失配后主串要回头，KMP 用 next 数组记住“已经匹配的前缀”，只退模式串，主串指针一路向前。',
    points: [
      'next[j] 是模式串前 j 个字符的最长相等前后缀长度。',
      '失配时 i 不动，j = next[j]，已经匹配的前缀不用再比。',
      '匹配成功的起点是 i − m + 1；总复杂度 O(n + m)。',
      'next 求错会导致漏匹配或死循环，手算时先写前缀表。',
    ],
    watch: ['看主串指针 i 是否回退', '看 j 失配后跳到 next 的哪一格'],
  },
  {
    id: 'dp',
    title: '动态规划：状态与转移',
    category: 'dp',
    algorithmId: 'dp/knapsack-01',
    summary: 'DP 把大问题拆成重叠子问题，用表保存子问题答案；关键是定义状态、写转移、定边界和填表顺序。',
    points: [
      '状态要能完整描述“当前面临的子问题”，且满足无后效性。',
      '转移方程按最后一步/最后一件物品分类讨论。',
      '边界是“最小子问题”的答案，填表顺序要保证依赖项先算好。',
      '最优子结构保证大问题最优解由子问题最优解拼成。',
    ],
    watch: ['看 dp 表的行/列分别代表什么', '每个格子从哪些旧格子转移而来'],
  },
  {
    id: 'greedy',
    title: '贪心：局部最优与正确性',
    category: 'greedy',
    algorithmId: 'greedy/activity-select',
    summary: '贪心每一步都选当前看起来最好的选项，但只有满足贪心选择性质与最优子结构时，局部最优才能通向全局最优。',
    points: [
      '先确定排序键/选择规则，再顺序做不可撤销的选择。',
      '交换论证：把任意最优解的第一个选择换成贪心选择，解不变差。',
      '最优子结构：选完之后剩下的仍是同类子问题。',
      '不满足条件时会失效，例如纸币找零的贪心可能不是最少张数。',
    ],
    watch: ['看选择的区间/物品按什么键排序', '每次选择后，剩余候选集合如何变化'],
  },
  {
    id: 'backtracking',
    title: '回溯：选择、递归与撤销',
    category: 'backtracking',
    algorithmId: 'backtracking/n-queens',
    summary: '回溯是带撤销的穷举：在每一层做一个选择，递归进入下一层，发现不可行就退回并撤销选择。',
    points: [
      '解空间是一棵树，每个结点代表一个部分解。',
      '做选择 → 递归 → 撤销选择，三步必须成对出现。',
      '剪枝在递归前判断“当前部分解是否还有可能”，越早剪越省。',
      'N 皇后按行放皇后，检查同列与两条对角线即可。',
    ],
    watch: ['看棋盘上的皇后如何放置与撤销', '剪枝发生时，递归栈停在哪一层'],
  },
];

export const CONCEPT_MAP = new Map(CONCEPTS.map((topic) => [topic.id, topic]));
