/**
 * 独立 JS 参考实现（只依赖输入数据，不读取 C 源码）。
 *
 * 所有函数都按“问题语义”实现，尽量使用与 C 源码不同的算法或数据结构，
 * 这样一致性才有意义：例如 MST 用 Kruskal 校验 Prim、全源最短路用多次
 * Dijkstra 校验 Floyd、DAG 最短路用拓扑 DP 校验 Bellman-Ford。
 */

export interface Edge {
  u: number;
  v: number;
  w: number;
}

export interface Interval {
  l: number;
  r: number;
}

export type Pair = [number, number];

// ---------------------------------------------------------------------------
// 通用工具
// ---------------------------------------------------------------------------

export function toInts(text: string): number[] {
  const matched = text.match(/-?\d+/g);
  return matched ? matched.map((item) => Number(item)) : [];
}

export function lines(text: string): string[] {
  return text.length === 0 ? [] : text.split('\n');
}

export function sum(nums: readonly number[]): number {
  let total = 0;
  for (const n of nums) total += n;
  return total;
}

export function numsLine(nums: readonly number[]): string {
  return nums.join(' ');
}

// ---------------------------------------------------------------------------
// 并查集（用于 MST / union-find 参考）
// ---------------------------------------------------------------------------

export class DSU {
  private readonly parent: number[];
  private readonly rank: number[];

  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.rank = new Array<number>(n).fill(0);
  }

  find(x: number): number {
    let root = x;
    while (this.parent[root] !== root) root = this.parent[root];
    let cursor = x;
    while (this.parent[cursor] !== cursor) {
      const next = this.parent[cursor];
      this.parent[cursor] = root;
      cursor = next;
    }
    return root;
  }

  union(a: number, b: number): boolean {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    if (this.rank[ra] < this.rank[rb]) {
      this.parent[ra] = rb;
    } else if (this.rank[ra] > this.rank[rb]) {
      this.parent[rb] = ra;
    } else {
      this.parent[rb] = ra;
      this.rank[ra] += 1;
    }
    return true;
  }

  rootOf(): number[] {
    return this.parent.map((_, i) => this.find(i));
  }

  setCount(): number {
    let count = 0;
    for (let i = 0; i < this.parent.length; i++) {
      if (this.find(i) === i) count++;
    }
    return count;
  }
}

// ---------------------------------------------------------------------------
// 图：结构输出
// ---------------------------------------------------------------------------

/** 无向带权邻接矩阵；重复边按输入顺序后写覆盖（与内容中“矩阵赋值”语义一致）。 */
export function undirectedMatrix(n: number, edges: readonly Edge[]): number[][] {
  const g = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const e of edges) {
    g[e.u][e.v] = e.w;
    g[e.v][e.u] = e.w;
  }
  return g;
}

/**
 * 邻接表（头插法）：对每条边依次把弧结点插到两端链表的头部，
 * 因此每条链的遍历顺序是输入顺序的逆序。
 */
export function adjListHeadInsertion(
  n: number,
  edges: readonly Edge[],
): Array<Array<{ to: number; w: number }>> {
  const heads: Array<Array<{ to: number; w: number }>> = Array.from({ length: n }, () => []);
  for (const e of edges) {
    heads[e.u].unshift({ to: e.v, w: e.w });
    heads[e.v].unshift({ to: e.u, w: e.w });
  }
  return heads;
}

export function formatAdjList(heads: Array<Array<{ to: number; w: number }>>): string {
  return heads
    .map((chain, i) => `${i}:${chain.map((arc) => ` (${arc.to},${arc.w})`).join('')}`)
    .join('\n');
}

// ---------------------------------------------------------------------------
// 图：遍历
// ---------------------------------------------------------------------------

function undirectedBoolMatrix(n: number, edges: readonly Pair[]): boolean[][] {
  const g = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  for (const [u, v] of edges) {
    g[u][v] = true;
    g[v][u] = true;
  }
  return g;
}

/** BFS：从 0 出发，邻居按下标升序扫描（与“邻接矩阵逐列扫描”的语义一致）。 */
export function bfsOrder(n: number, edges: readonly Pair[]): number[] {
  const g = undirectedBoolMatrix(n, edges);
  const seen = new Array<boolean>(n).fill(false);
  seen[0] = true;
  const queue: number[] = [0];
  const order: number[] = [];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    order.push(u);
    for (let v = 0; v < n; v++) {
      if (g[u][v] && !seen[v]) {
        seen[v] = true;
        queue.push(v);
      }
    }
  }
  return order;
}

/** DFS（递归）：从 0 出发，邻居按下标升序深入。 */
export function dfsOrder(n: number, edges: readonly Pair[]): number[] {
  const g = undirectedBoolMatrix(n, edges);
  const seen = new Array<boolean>(n).fill(false);
  const order: number[] = [];
  const visit = (u: number): void => {
    seen[u] = true;
    order.push(u);
    for (let v = 0; v < n; v++) {
      if (g[u][v] && !seen[v]) visit(v);
    }
  };
  visit(0);
  return order;
}

// ---------------------------------------------------------------------------
// 图：最小生成树（Kruskal，独立于 Prim）
// ---------------------------------------------------------------------------

export function kruskalMstWeight(n: number, edges: readonly Edge[]): number {
  const dsu = new DSU(n);
  const sorted = [...edges].sort((a, b) => a.w - b.w);
  let total = 0;
  let picked = 0;
  for (const e of sorted) {
    if (dsu.union(e.u, e.v)) {
      total += e.w;
      picked++;
      if (picked === n - 1) break;
    }
  }
  return picked === n - 1 ? total : Number.NaN;
}

// ---------------------------------------------------------------------------
// 图：最短路
// ---------------------------------------------------------------------------

/** 单源最短路（邻接表 + O(n²) 选点），不可达为 Infinity。 */
export function dijkstraDist(n: number, edges: readonly Edge[], src = 0): number[] {
  const out: Array<Array<{ to: number; w: number }>> = Array.from({ length: n }, () => []);
  for (const e of edges) out[e.u].push({ to: e.v, w: e.w });
  const dist = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  const done = new Array<boolean>(n).fill(false);
  dist[src] = 0;
  for (let round = 0; round < n; round++) {
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (!done[i] && (pick === -1 || dist[i] < dist[pick])) pick = i;
    }
    if (pick === -1) break;
    done[pick] = true;
    for (const arc of out[pick]) {
      if (dist[pick] + arc.w < dist[arc.to]) dist[arc.to] = dist[pick] + arc.w;
    }
  }
  return dist;
}

/** 全源最短路：对每个源点跑一次 Dijkstra（独立于 Floyd 三重循环）。 */
export function allPairsShortest(n: number, edges: readonly Edge[]): number[][] {
  return Array.from({ length: n }, (_, src) => dijkstraDist(n, edges, src));
}

/** DAG 单源最短路（拓扑序 DP，独立于 Bellman-Ford 的反复松弛）。 */
export function dagShortestDist(n: number, edges: readonly Edge[], src = 0): number[] {
  const out: Array<Array<{ to: number; w: number }>> = Array.from({ length: n }, () => []);
  const indeg = new Array<number>(n).fill(0);
  for (const e of edges) {
    out[e.u].push({ to: e.v, w: e.w });
    indeg[e.v] += 1;
  }
  const queue: number[] = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
  const topo: number[] = [];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    topo.push(u);
    for (const arc of out[u]) {
      indeg[arc.to] -= 1;
      if (indeg[arc.to] === 0) queue.push(arc.to);
    }
  }
  if (topo.length !== n) throw new Error('dagShortestDist 收到含环输入');
  const dist = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  dist[src] = 0;
  for (const u of topo) {
    if (!Number.isFinite(dist[u])) continue;
    for (const arc of out[u]) {
      if (dist[u] + arc.w < dist[arc.to]) dist[arc.to] = dist[u] + arc.w;
    }
  }
  return dist;
}

/**
 * AOE 关键路径（标准教材定义）：ve 为最早发生时间，vl 为最迟发生时间
 * （汇点取工期，其余取后继 vl - w 的最小值），crit 为关键活动（输入顺序）。
 */
export function aoe(
  n: number,
  edges: readonly Edge[],
): { ve: number[]; vl: number[]; crit: Edge[]; duration: number } {
  const out: Edge[][] = Array.from({ length: n }, () => []);
  const indeg = new Array<number>(n).fill(0);
  for (const e of edges) {
    out[e.u].push(e);
    indeg[e.v] += 1;
  }
  const queue: number[] = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
  const topo: number[] = [];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    topo.push(u);
    for (const e of out[u]) {
      indeg[e.v] -= 1;
      if (indeg[e.v] === 0) queue.push(e.v);
    }
  }
  if (topo.length !== n) throw new Error('aoe 收到含环输入');

  const ve = new Array<number>(n).fill(0);
  for (const u of topo) {
    for (const e of out[u]) ve[e.v] = Math.max(ve[e.v], ve[u] + e.w);
  }
  let duration = 0;
  for (const value of ve) duration = Math.max(duration, value);

  const vl = new Array<number>(n).fill(duration);
  for (let t = topo.length - 1; t >= 0; t--) {
    const u = topo[t];
    for (const e of out[u]) vl[u] = Math.min(vl[u], vl[e.v] - e.w);
  }

  const crit = edges.filter((e) => ve[e.u] + e.w === vl[e.v]);
  return { ve, vl, crit, duration };
}

// ---------------------------------------------------------------------------
// 动态规划
// ---------------------------------------------------------------------------

export function climbStairs(n: number): number {
  const dp = new Array<number>(n + 1).fill(0);
  dp[0] = 1;
  if (n >= 1) dp[1] = 1;
  for (let i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];
  return dp[n];
}

export function houseRobber(values: readonly number[]): number {
  let prev2 = 0;
  let prev1 = 0;
  for (const value of values) {
    const take = prev2 + value;
    prev2 = prev1;
    prev1 = Math.max(prev1, take);
  }
  return prev1;
}

export function maxSubarray(values: readonly number[]): number {
  let best = values[0];
  let current = values[0];
  for (let i = 1; i < values.length; i++) {
    current = Math.max(values[i], current + values[i]);
    best = Math.max(best, current);
  }
  return best;
}

export function lisLength(values: readonly number[]): number {
  const dp = new Array<number>(values.length).fill(1);
  let best = 1;
  for (let i = 1; i < values.length; i++) {
    for (let j = 0; j < i; j++) {
      if (values[j] < values[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
    }
    best = Math.max(best, dp[i]);
  }
  return best;
}

export function lcsLength(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

export interface Item {
  w: number;
  v: number;
}

export function knapsack01(items: readonly Item[], cap: number): number {
  const dp = new Array<number>(cap + 1).fill(0);
  for (const item of items) {
    for (let j = cap; j >= item.w; j--) dp[j] = Math.max(dp[j], dp[j - item.w] + item.v);
  }
  return dp[cap];
}

export function knapsackFull(items: readonly Item[], cap: number): number {
  const dp = new Array<number>(cap + 1).fill(0);
  for (const item of items) {
    for (let j = item.w; j <= cap; j++) dp[j] = Math.max(dp[j], dp[j - item.w] + item.v);
  }
  return dp[cap];
}

/** 最少硬币数；凑不出返回 -1。 */
export function coinChangeMin(coins: readonly number[], amount: number): number {
  const dp = new Array<number>(amount + 1).fill(Number.POSITIVE_INFINITY);
  dp[0] = 0;
  for (let j = 1; j <= amount; j++) {
    for (const coin of coins) {
      if (coin <= j && dp[j - coin] + 1 < dp[j]) dp[j] = dp[j - coin] + 1;
    }
  }
  return Number.isFinite(dp[amount]) ? dp[amount] : -1;
}

export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]) + 1;
    }
  }
  return dp[a.length][b.length];
}

/** m 行 n 列网格：C(m+n-2, m-1) 的组合数（与 DP 不同的实现路径）。 */
export function uniquePaths(m: number, n: number): number {
  const total = m + n - 2;
  const pick = Math.min(m - 1, n - 1);
  let result = 1;
  for (let i = 1; i <= pick; i++) {
    result = (result * (total - pick + i)) / i;
  }
  return Math.round(result);
}

export function stockOnce(prices: readonly number[]): number {
  let minPrice = prices[0];
  let best = 0;
  for (let i = 1; i < prices.length; i++) {
    minPrice = Math.min(minPrice, prices[i]);
    best = Math.max(best, prices[i] - minPrice);
  }
  return best;
}

export function stoneMerge(weights: readonly number[]): number {
  const n = weights.length;
  const prefix = new Array<number>(n + 1).fill(0);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + weights[i];
  const dp = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      let best = Number.POSITIVE_INFINITY;
      for (let k = i; k < j; k++) {
        best = Math.min(best, dp[i][k] + dp[k + 1][j] + prefix[j + 1] - prefix[i]);
      }
      dp[i][j] = best;
    }
  }
  return n === 0 ? 0 : dp[0][n - 1];
}

// ---------------------------------------------------------------------------
// 贪心
// ---------------------------------------------------------------------------

/** 活动选择（右端点互不相同 → 选择唯一）：返回被选活动原始编号。 */
export function activitySelect(intervals: readonly Interval[]): number[] {
  const order = intervals
    .map((interval, index) => ({ l: interval.l, r: interval.r, id: index + 1 }))
    .sort((a, b) => a.r - b.r);
  const chosen: number[] = [];
  let lastEnd = Number.NEGATIVE_INFINITY;
  for (const item of order) {
    if (item.l >= lastEnd) {
      chosen.push(item.id);
      lastEnd = item.r;
    }
  }
  return chosen;
}

/** 区间调度最大数量（按右端点排序的 DP，独立于贪心过程）。 */
export function intervalScheduleOpt(intervals: readonly Interval[]): number {
  const sorted = [...intervals].sort((a, b) => a.r - b.r);
  const dp = new Array<number>(sorted.length + 1).fill(0);
  for (let i = 1; i <= sorted.length; i++) {
    let compatible = i - 1;
    while (compatible > 0 && sorted[compatible - 1].r > sorted[i - 1].l) compatible--;
    dp[i] = Math.max(dp[i - 1], 1 + dp[compatible]);
  }
  return dp[sorted.length];
}

/** 分发糖果：每人 = max(以我结尾的严格递增长度, 以我开头的严格递减长度)。 */
export function candyCounts(rating: readonly number[]): number[] {
  const n = rating.length;
  const inc = new Array<number>(n).fill(1);
  const dec = new Array<number>(n).fill(1);
  for (let i = 1; i < n; i++) {
    if (rating[i] > rating[i - 1]) inc[i] = inc[i - 1] + 1;
  }
  for (let i = n - 2; i >= 0; i--) {
    if (rating[i] > rating[i + 1]) dec[i] = dec[i + 1] + 1;
  }
  return rating.map((_, i) => Math.max(inc[i], dec[i]));
}

/** 贪心找零张数（面值降序，能换几张换几张，允许最后有剩余）。 */
export function coinGreedyCount(coins: readonly number[], amount: number): number {
  const sorted = [...coins].sort((a, b) => b - a);
  let remain = amount;
  let count = 0;
  for (const coin of sorted) {
    const used = Math.floor(remain / coin);
    count += used;
    remain -= used * coin;
  }
  return count;
}

/** 分数背包最大价值（按 v/w 降序，浮点）。 */
export function fractionalKnapsack(items: readonly Item[], cap: number): number {
  const sorted = [...items].sort((a, b) => b.v * a.w - a.v * b.w);
  let remain = cap;
  let total = 0;
  for (const item of sorted) {
    if (remain >= item.w) {
      total += item.v;
      remain -= item.w;
    } else {
      total += (item.v * remain) / item.w;
      remain = 0;
    }
  }
  return total;
}

/** 加油站：总油量不足返回 -1；否则返回所有合法起点（用于唯一性判断）。 */
export function gasStationValidStarts(
  gas: readonly number[],
  cost: readonly number[],
): { total: number; starts: number[] } {
  const n = gas.length;
  let total = 0;
  for (let i = 0; i < n; i++) total += gas[i] - cost[i];
  const starts: number[] = [];
  for (let start = 0; start < n; start++) {
    let tank = 0;
    let ok = true;
    for (let step = 0; step < n; step++) {
      const i = (start + step) % n;
      tank += gas[i] - cost[i];
      if (tank < 0) {
        ok = false;
        break;
      }
    }
    if (ok) starts.push(start);
  }
  return { total, starts };
}

/**
 * 跳跃游戏：返回是否可达终点，以及“标准贪心”得到的最远下标（不提前停在终点）。
 * 内容实现一旦 `farthest >= n-1` 就提前 break，因此它打印的最远下标可能被截断，
 * 只能做区间校验；但“是否可达”必须与本函数完全一致。
 */
export function jumpGameReach(a: readonly number[]): { reachable: boolean; farthest: number } {
  const n = a.length;
  let farthest = 0;
  for (let i = 0; i < n; i++) {
    if (i > farthest) break;
    farthest = Math.max(farthest, i + a[i]);
  }
  return { reachable: farthest >= n - 1, farthest };
}

/** 合并果子（Huffman）：用小根堆模拟，返回总代价。 */
export function mergeFruitTotal(weights: readonly number[]): number {
  const heap = new MinHeap(weights);
  let total = 0;
  while (heap.size > 1) {
    const a = heap.pop() as number;
    const b = heap.pop() as number;
    const merged = a + b;
    total += merged;
    heap.push(merged);
  }
  return total;
}

export class MinHeap {
  private readonly data: number[] = [];

  constructor(values: readonly number[] = []) {
    for (const value of values) this.push(value);
  }

  get size(): number {
    return this.data.length;
  }

  push(value: number): void {
    this.data.push(value);
    let i = this.data.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.data[parent] <= this.data[i]) break;
      this.swap(parent, i);
      i = parent;
    }
  }

  pop(): number | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop() as number;
    if (this.data.length > 0) {
      this.data[0] = last;
      let i = 0;
      for (;;) {
        const left = i * 2 + 1;
        const right = left + 1;
        let smallest = i;
        if (left < this.data.length && this.data[left] < this.data[smallest]) smallest = left;
        if (right < this.data.length && this.data[right] < this.data[smallest]) smallest = right;
        if (smallest === i) break;
        this.swap(smallest, i);
        i = smallest;
      }
    }
    return top;
  }

  private swap(a: number, b: number): void {
    const tmp = this.data[a];
    this.data[a] = this.data[b];
    this.data[b] = tmp;
  }
}

/** 引爆气球：最少箭数与每支箭坐标（按右端点排序的贪心）。 */
export function minArrows(intervals: readonly Interval[]): { count: number; positions: number[] } {
  const sorted = [...intervals].sort((a, b) => a.r - b.r);
  const positions: number[] = [];
  for (const interval of sorted) {
    const last = positions.length > 0 ? positions[positions.length - 1] : Number.NEGATIVE_INFINITY;
    if (interval.l > last) positions.push(interval.r);
  }
  return { count: positions.length, positions };
}

// ---------------------------------------------------------------------------
// 回溯
// ---------------------------------------------------------------------------

/** 升序全排列，按字典序。 */
export function permutationsSorted(values: readonly number[]): number[][] {
  const sorted = [...values].sort((a, b) => a - b);
  const used = new Array<boolean>(sorted.length).fill(false);
  const path: number[] = [];
  const result: number[][] = [];
  const walk = (): void => {
    if (path.length === sorted.length) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < sorted.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(sorted[i]);
      walk();
      path.pop();
      used[i] = false;
    }
  };
  walk();
  return result;
}

/**
 * 子集枚举顺序：第一个元素是最高位，按位掩码 0..2^n-1 递增。
 * （即“每个元素先不选、再选”的决策树最右叶子顺序，与内容输出一致）
 */
export function subsetsInBinaryOrder(values: readonly number[]): number[][] {
  const n = values.length;
  const result: number[][] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    const subset: number[] = [];
    for (let i = 0; i < n; i++) {
      if (mask & (1 << (n - 1 - i))) subset.push(values[i]);
    }
    result.push(subset);
  }
  return result;
}

/** 组合总和：候选升序、每个可用多次，按字典序输出。 */
export function combinationSumLex(candidates: readonly number[], target: number): number[][] {
  const sorted = [...candidates].sort((a, b) => a - b);
  const path: number[] = [];
  const result: number[][] = [];
  const walk = (start: number, remain: number): void => {
    if (remain === 0) {
      result.push([...path]);
      return;
    }
    for (let i = start; i < sorted.length; i++) {
      if (sorted[i] > remain) break;
      path.push(sorted[i]);
      walk(i, remain - sorted[i]);
      path.pop();
    }
  };
  walk(0, target);
  return result;
}

/** N 皇后：每行皇后列号（1 基）。 */
export function nQueensSolutions(n: number): number[][] {
  const cols: number[] = [];
  const result: number[][] = [];
  const safe = (row: number, col: number): boolean => {
    for (let i = 0; i < row; i++) {
      if (cols[i] === col || Math.abs(cols[i] - col) === row - i) return false;
    }
    return true;
  };
  const walk = (row: number): void => {
    if (row === n) {
      result.push(cols.map((c) => c + 1));
      return;
    }
    for (let col = 0; col < n; col++) {
      if (!safe(row, col)) continue;
      cols.push(col);
      walk(row + 1);
      cols.pop();
    }
  };
  walk(0);
  return result;
}

// ---------------------------------------------------------------------------
// 进阶
// ---------------------------------------------------------------------------

/** 最长无重复字符子串长度（滑动窗口，记录字符最后位置）。 */
export function longestUniqueSubstringLength(s: string): number {
  const last = new Map<string, number>();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const prev = last.get(s[right]);
    if (prev !== undefined && prev >= left) left = prev + 1;
    last.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

/** 三数之和：暴力枚举所有下标三元组，去重（值层面）。 */
export function threeSumUnique(values: readonly number[]): number[][] {
  const found = new Map<string, number[]>();
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      for (let k = j + 1; k < values.length; k++) {
        if (values[i] + values[j] + values[k] !== 0) continue;
        const triplet = [values[i], values[j], values[k]].sort((a, b) => a - b);
        found.set(triplet.join(','), triplet);
      }
    }
  }
  return [...found.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
}

/** 二分答案：最小可行吃香蕉速度（1..maxPile 暴力扫描）。 */
export function minEatingSpeed(piles: readonly number[], h: number): number {
  let maxPile = 0;
  for (const pile of piles) maxPile = Math.max(maxPile, pile);
  for (let speed = 1; speed <= maxPile; speed++) {
    let hours = 0;
    for (const pile of piles) hours += Math.ceil(pile / speed);
    if (hours <= h) return speed;
  }
  return maxPile;
}

// ---------------------------------------------------------------------------
// 输出解析
// ---------------------------------------------------------------------------

/** 解析 "u - v : w" 形式的边行（Prim / Kruskal 输出）。 */
export function parseEdgeLines(text: string): { edges: Edge[]; other: string[] } {
  const edges: Edge[] = [];
  const other: string[] = [];
  for (const line of lines(text)) {
    const matched = /^(\d+) - (\d+) : (-?\d+)$/.exec(line);
    if (matched) {
      edges.push({ u: Number(matched[1]), v: Number(matched[2]), w: Number(matched[3]) });
    } else if (line.length > 0) {
      other.push(line);
    }
  }
  return { edges, other };
}

/** 解析每行若干个整数的输出（用于解集/三元组）。 */
export function parseNumberRows(text: string): number[][] {
  return lines(text)
    .filter((line) => line.trim().length > 0)
    .map((line) => line.trim().split(/\s+/).map(Number));
}

/** 把二维数组转成“每行空格分隔”的文本。 */
export function formatRows(rows: ReadonlyArray<readonly number[]>): string {
  return rows.map((row) => row.join(' ')).join('\n');
}

export function sortedKey(values: readonly number[]): string {
  return [...values].sort((a, b) => a - b).join(',');
}
