/**
 * 例题到已有算法的显式映射。
 * relation=specific 表示算法就是本题解法；related 只表示可参考的相邻演示，
 * 不能把它的 main.cpp 当作本题代码，也不能据此判定例题已覆盖。
 */
export const EXAMPLE_ALGORITHM_LINKS: Record<string, string[]> = {
  'algo-p1-1-algorithm-basics::对 8 2 4 9 3 6 做插入排序': ['sort/insert'],
  'algo-p1-2-merge-sort::合并两组有序序列 20 12 | 13 11 | 7 9 | 2 1': ['sort/merge'],
  'algo-p1-2-merge-sort::练习：求逆序数': ['sort/merge'],
  'algo-p2-1-quicksort::对 6 10 13 5 8 3 2 11 做一次划分': ['sort/quick'],
  'algo-p2-2-heap-sort::把 {34, 39, 20, 65, 47, 12, 98, 73, 81, 56} 建成大根堆': ['sort/heap'],
  'algo-p2-2-heap-sort::删除堆顶元素 98': ['sort/heap'],
  'algo-p2-2-heap-sort::用堆排序把 {20, 60, 26, 30, 36, 10} 排成递增序列': ['sort/heap'],
  'algo-p3-1-divide-and-conquer::在 3 5 7 8 9 12 15 中二分查找 9': ['search/binary-search'],
  'algo-p5-1-dp-rod-matrix-chain::矩阵连乘 A1…A6（30×35、35×15、15×5、5×10、10×20、20×25）': ['dp/matrix-chain'],
  'algo-p6-1-dp-lcs-optimal-bst::X=A B C B D A B 与 Y=B D C A B A 的 LCS 表': ['dp/lcs'],
  'algo-p6-1-dp-lcs-optimal-bst::两棵 BST 的期望搜索代价 2.8 与 2.75': ['dp/optimal-bst'],
  'algo-p7-1-greedy-activity::11 个活动的安排': ['greedy/activity-select'],
  'algo-p7-1-greedy-activity::0-1 背包：容量 50，物品 10kg/60 元、20kg/100 元、30kg/120 元': ['dp/knapsack-01'],
  'algo-p7-2-greedy-huffman::频率 a:45、b:13、c:12、d:16、e:9、f:5 的哈夫曼编码': ['tree/huffman'],
  'algo-p8-1-single-source-shortest-path::Dijkstra 在一个 5 结点图上的执行过程': ['graph/dijkstra'],
  'algo-p8-1-single-source-shortest-path::Bellman-Ford 的 4 轮松弛': ['graph/bellman-ford'],
  'algo-p8-2-minimum-spanning-tree::Kruskal：按权从小到大扫边': ['graph/kruskal'],
  'algo-p8-2-minimum-spanning-tree::Prim：从一个根结点长成一棵树': ['graph/prim'],
  'algo-p9-1-elementary-graph-algorithms::BFS 逐层扩展一个 4 结点有向图': ['graph/bfs'],
  'algo-p9-1-elementary-graph-algorithms::DFS 遍历并写时间戳': ['graph/dfs'],
  'algo-p9-2-all-pairs-shortest-paths::奶牛比赛：5 头牛、5 场比赛（4-3、4-2、3-2、1-2、2-5）': ['graph/floyd'],
  'algo-p9-2-all-pairs-shortest-paths::练习：无环图按“入度为 0”输出': ['graph/topological-sort'],
  'algo-p11-maximum-flow::一个流值为 19、最大流为 23 的网络': ['graph/max-flow'],
  'algo-p12-1-maximum-matching::匈牙利算法求 6+6 顶点二分图的最大匹配': ['graph/bipartite-match'],
  'algo-p3-2-linear-sorting-order-statistics::对 4 1 3 4 3 做计数排序': ['sort/radix'],
  'algo-p3-2-linear-sorting-order-statistics::对 329 457 657 839 436 720 355 做基数排序': ['sort/radix'],
  'summer-string::Balanced Brackets': ['stack-queue/bracket-match'],
  'summer-dp::3 件物品、容量 9': ['dp/knapsack-01'],
  'summer-dp::爬 6 阶': ['dp/climb-stairs'],
  'summer-dp::恰好装满': ['dp/knapsack-01'],
  'summer-string::KMP 的 next 数组': ['array-string/kmp'],
};

/** 仅相关、不是本题专用实现的映射。 */
export const RELATED_EXAMPLE_LINKS: Record<string, string> = {
  'algo-p1-2-merge-sort::练习：求逆序数': '归并排序动画只演示排序，不含逆序对计数；本题代码在展开区，计数状态为 ans+=m-i+1。',
  'summer-dp::恰好装满': '0/1 背包动画用全 0 初始化，求“不超过容量”的最大价值；本题需要 -INF 不可达状态，不能用动画结果代替。',
  'algo-p3-2-linear-sorting-order-statistics::对 4 1 3 4 3 做计数排序': '基数排序按位分桶，不是本题的计数数组 + 前缀和 + 从右往左稳定放置。',
  'algo-p9-2-all-pairs-shortest-paths::奶牛比赛：5 头牛、5 场比赛（4-3、4-2、3-2、1-2、2-5）': 'Floyd 动画只给距离矩阵；本题还要做传递可达性和“与其余 n-1 头牛关系是否都确定”的排名判定。',
  'ds-linear::三元组稀疏矩阵转置': '三元组动画演示存储结构，不演示本题的按列扫描转置；转置代码以展开区为准。',
  'ds-tree::由中序与后序还原二叉树': '中序/后序动画演示遍历顺序，不演示由两种序列重建唯一树的过程。',
};

export interface ExampleAlgorithmLink {
  id: string;
  relation: 'specific' | 'related';
  note?: string;
}

export function exampleAlgorithmLinks(lectureId: string, exampleTitle: string, ids: string[]): ExampleAlgorithmLink[] {
  const key = `${lectureId}::${exampleTitle}`;
  const note = RELATED_EXAMPLE_LINKS[key];
  return ids.map((id) => ({ id, relation: note ? 'related' : 'specific', ...(note ? { note } : {}) }));
}

/** 例题自己的样例数据；进入动画时临时覆盖，不修改用户历史输入。 */
export const EXAMPLE_SAMPLES: Record<string, { input: string; output: string }> = {
  'prog-ch3-control-flow::二分查找的区间': { input: '6\n1 3 5 7 9 11\n7', output: 'index = 3\ncmp = 3' },
  'prog-ch4-array-string::二分查找手算': { input: '8\n1 3 5 7 9 11 13 15\n15', output: 'index = 7\ncmp = 4' },
  'algo-p3-1-divide-and-conquer::在 3 5 7 8 9 12 15 中二分查找 9': {
    input: '7\n3 5 7 8 9 12 15\n9',
    output: 'index = 4\ncmp = 3',
  },
  'algo-p6-1-dp-lcs-optimal-bst::X=A B C B D A B 与 Y=B D C A B A 的 LCS 表': {
    input: 'ABCBDAB BDCABA',
    output: '4',
  },
  'summer-dp::爬 6 阶': { input: '6', output: '13' },
};

