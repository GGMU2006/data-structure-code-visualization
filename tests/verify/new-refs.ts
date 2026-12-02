/**
 * `verify-new.test.ts` 专用的独立 JS 参考实现与结构校验器。
 *
 * 这些实现只依据算法定义重写（递归 / 暴力枚举 / 最大流最小割定理），
 * 与 content 下 C 代码的循环顺序、数组布局、输出格式无关，
 * 用于对 5 条新增算法做交叉验证。
 */

export interface DirectedEdge {
  u: number;
  v: number;
  cap: number;
}

export interface UndirectedEdge {
  u: number;
  v: number;
}

/** 矩阵链乘：自顶向下枚举最后一处分隔点，返回最小标量乘法次数。 */
export function matrixChainMinCost(dims: readonly number[]): number {
  const n = dims.length - 1;
  if (n <= 1) return 0;
  const memo = new Map<string, number>();
  const solve = (l: number, r: number): number => {
    if (l === r) return 0;
    const key = `${l},${r}`;
    const cached = memo.get(key);
    if (cached !== undefined) return cached;
    let best = Number.POSITIVE_INFINITY;
    for (let k = l; k < r; k++) {
      const cost = solve(l, k) + solve(k + 1, r) + dims[l] * dims[k + 1] * dims[r + 1];
      if (cost < best) best = cost;
    }
    memo.set(key, best);
    return best;
  };
  return solve(0, n - 1);
}

/** 最优二叉搜索树：区间权和 + 枚举根，返回最小加权查找代价。 */
export function optimalBstMinCost(freq: readonly number[]): number {
  const n = freq.length;
  if (n === 0) return 0;
  const prefix: number[] = [0];
  for (let i = 0; i < n; i++) prefix.push(prefix[i] + freq[i]);
  const memo = new Map<string, number>();
  const solve = (l: number, r: number): number => {
    if (l > r) return 0;
    const key = `${l},${r}`;
    const cached = memo.get(key);
    if (cached !== undefined) return cached;
    let bestSubtree = Number.POSITIVE_INFINITY;
    for (let k = l; k <= r; k++) {
      const cost = solve(l, k - 1) + solve(k + 1, r);
      if (cost < bestSubtree) bestSubtree = cost;
    }
    const total = bestSubtree + (prefix[r + 1] - prefix[l]);
    memo.set(key, total);
    return total;
  };
  return solve(0, n - 1);
}

/** 有向图最大流：标准 Edmonds-Karp（BFS 找最短增广路 + 残量矩阵）。 */
export function maxFlowEdmondsKarp(
  n: number,
  edges: readonly DirectedEdge[],
  s: number,
  t: number,
): number {
  const residual: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const edge of edges) residual[edge.u][edge.v] += edge.cap;

  let total = 0;
  for (;;) {
    const parent = new Array<number>(n).fill(-1);
    const seen = new Array<boolean>(n).fill(false);
    seen[s] = true;
    const queue: number[] = [s];
    for (let head = 0; head < queue.length && !seen[t]; head++) {
      const u = queue[head];
      for (let v = 0; v < n; v++) {
        if (!seen[v] && residual[u][v] > 0) {
          seen[v] = true;
          parent[v] = u;
          queue.push(v);
        }
      }
    }
    if (!seen[t]) break;
    let add = Number.POSITIVE_INFINITY;
    for (let v = t; v !== s; v = parent[v]) add = Math.min(add, residual[parent[v]][v]);
    for (let v = t; v !== s; v = parent[v]) {
      const u = parent[v];
      residual[u][v] -= add;
      residual[v][u] += add;
    }
    total += add;
  }
  return total;
}

/**
 * 用「最大流最小割定理」暴力枚举所有 s-t 割，返回最小割容量。
 * 顶点数很小（n ≤ 5），枚举 2^(n-2) 个子集即可；与 EK 实现互相独立。
 */
export function maxFlowByMinCut(
  n: number,
  edges: readonly DirectedEdge[],
  s: number,
  t: number,
): number {
  const middle: number[] = [];
  for (let v = 0; v < n; v++) if (v !== s && v !== t) middle.push(v);
  let best = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 1 << middle.length; mask++) {
    const sourceSide = new Array<boolean>(n).fill(false);
    sourceSide[s] = true;
    for (let i = 0; i < middle.length; i++) {
      if ((mask & (1 << i)) !== 0) sourceSide[middle[i]] = true;
    }
    let cut = 0;
    for (const edge of edges) {
      if (sourceSide[edge.u] && !sourceSide[edge.v]) cut += edge.cap;
    }
    if (cut < best) best = cut;
  }
  return best;
}

/**
 * 二分图最大匹配：暴力搜索每个左点「不选 / 选一个未占用右点」，
 * 返回最大匹配边数。与匈牙利增广路写法完全无关。
 */
export function maxBipartiteMatching(
  leftCount: number,
  rightCount: number,
  adj: readonly boolean[][],
): number {
  const usedRight = new Array<boolean>(rightCount).fill(false);
  let best = 0;
  const search = (u: number, count: number): void => {
    if (u === leftCount) {
      if (count > best) best = count;
      return;
    }
    search(u + 1, count);
    for (let v = 0; v < rightCount; v++) {
      if (!adj[u][v] || usedRight[v]) continue;
      usedRight[v] = true;
      search(u + 1, count + 1);
      usedRight[v] = false;
    }
  };
  search(0, 0);
  return best;
}

export interface EulerAnalysis {
  feasible: boolean;
  /** 奇度顶点（升序） */
  odd: number[];
  reason: string;
}

/**
 * 独立判定欧拉路是否存在：
 * 1) 奇度顶点数为 0 或 2；
 * 2) 忽略孤立点后，所有有边的顶点属于同一个连通块。
 */
export function eulerAnalysis(n: number, edges: readonly UndirectedEdge[]): EulerAnalysis {
  const degree = new Array<number>(n).fill(0);
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const edge of edges) {
    if (
      !Number.isInteger(edge.u) ||
      !Number.isInteger(edge.v) ||
      edge.u < 0 ||
      edge.u >= n ||
      edge.v < 0 ||
      edge.v >= n
    ) {
      throw new Error(`欧拉图参考判定收到非法顶点：${edge.u}-${edge.v}（n=${n}）`);
    }
    degree[edge.u] += 1;
    degree[edge.v] += 1;
    adj[edge.u].push(edge.v);
    adj[edge.v].push(edge.u);
  }

  const odd: number[] = [];
  for (let v = 0; v < n; v++) if (degree[v] % 2 === 1) odd.push(v);
  if (odd.length !== 0 && odd.length !== 2) {
    return { feasible: false, odd, reason: `奇度顶点 ${odd.length} 个（只允许 0 或 2）` };
  }

  const active = [];
  for (let v = 0; v < n; v++) if (degree[v] > 0) active.push(v);
  if (active.length === 0) return { feasible: true, odd, reason: '没有边，按平凡欧拉路处理' };

  const start = odd.length === 2 ? odd[0] : active[0];
  const seen = new Array<boolean>(n).fill(false);
  const queue: number[] = [start];
  seen[start] = true;
  for (let head = 0; head < queue.length; head++) {
    for (const next of adj[queue[head]]) {
      if (seen[next]) continue;
      seen[next] = true;
      queue.push(next);
    }
  }
  const unreachable = active.filter((v) => !seen[v]);
  if (unreachable.length > 0) {
    return {
      feasible: false,
      odd,
      reason: `有边的顶点不在同一连通块（无法到达：${unreachable.join(', ')}）`,
    };
  }
  return { feasible: true, odd, reason: odd.length === 2 ? '存在欧拉路径' : '存在欧拉回路' };
}

/**
 * 校验一段顶点序列是否恰好沿给定的无向边表走了一遍：
 * 长度必须是 m+1，每一步都对应一条尚未使用的边，最后所有边都用完。
 * 返回 null 表示合法，否则返回问题说明。
 */
export function checkEulerTrail(
  sequence: readonly number[],
  n: number,
  edges: readonly UndirectedEdge[],
): string | null {
  if (sequence.length !== edges.length + 1) {
    return `顶点序列长度 ${sequence.length}，走过 ${edges.length} 条边应输出 ${edges.length + 1} 个顶点`;
  }
  for (const vertex of sequence) {
    if (!Number.isInteger(vertex) || vertex < 0 || vertex >= n) {
      return `输出顶点 ${vertex} 超出 [0, ${n - 1}]`;
    }
  }
  const used = new Array<boolean>(edges.length).fill(false);
  for (let i = 0; i + 1 < sequence.length; i++) {
    const a = sequence[i];
    const b = sequence[i + 1];
    const index = edges.findIndex(
      (edge, j) => !used[j] && ((edge.u === a && edge.v === b) || (edge.u === b && edge.v === a)),
    );
    if (index === -1) return `第 ${i + 1} 步 ${a}→${b} 找不到可用的未走边`;
    used[index] = true;
  }
  const missing = used.findIndex((flag) => !flag);
  if (missing !== -1) return `边 ${edges[missing].u}-${edges[missing].v}（第 ${missing} 条）没有被走到`;
  return null;
}
