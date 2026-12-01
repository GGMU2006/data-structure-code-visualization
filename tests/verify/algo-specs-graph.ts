/**
 * 图分类（12 条）的独立验证用例。
 *
 * 输入规模严格控制在 C 源码的定长数组容量内：
 * 邻接矩阵 6×6 / DFS 5×5 / Floyd 5×5 / Bellman-Ford dist[5] / 边表 ≤ 10。
 */

import type { AlgoCase } from './algo-support';
import type { Rng } from './algo-rng';
import * as ref from './algo-ref';

/** 生成 count 个互不相同的无向顶点对（无自环）。 */
function distinctPairs(rng: Rng, n: number, count: number): ref.Pair[] {
  const maxPairs = (n * (n - 1)) / 2;
  if (count > maxPairs) throw new Error(`distinctPairs 越界：${count} > ${maxPairs}`);
  const seen = new Set<string>();
  const pairs: ref.Pair[] = [];
  let guard = 0;
  while (pairs.length < count && guard < 400) {
    guard++;
    const u = rng.int(0, n - 1);
    const v = rng.int(0, n - 1);
    if (u === v) continue;
    const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push([u, v]);
  }
  if (pairs.length !== count) throw new Error('distinctPairs 生成失败');
  return pairs;
}

function randomUndirectedEdges(rng: Rng, n: number, m: number): ref.Edge[] {
  return distinctPairs(rng, n, m).map(([u, v]) => ({ u, v, w: rng.int(1, 9) }));
}

/** 生成 n 个顶点、m 条边的连通无向带权图（先用随机树保证连通，再补边）。 */
function connectedWeightedGraph(rng: Rng, n: number, m: number): ref.Edge[] {
  const seen = new Set<string>();
  const key = (u: number, v: number) => `${Math.min(u, v)}-${Math.max(u, v)}`;
  const edges: ref.Edge[] = [];
  for (let v = 1; v < n; v++) {
    const u = rng.int(0, v - 1);
    seen.add(key(u, v));
    edges.push({ u, v, w: rng.int(1, 9) });
  }
  let guard = 0;
  while (edges.length < m && guard < 400) {
    guard++;
    const u = rng.int(0, n - 1);
    const v = rng.int(0, n - 1);
    if (u === v) continue;
    if (seen.has(key(u, v))) continue;
    seen.add(key(u, v));
    edges.push({ u, v, w: rng.int(1, 9) });
  }
  if (edges.length !== m) throw new Error('连通图补边失败');
  return rng.shuffle(edges);
}

/** 生成 n 个顶点、m 条边的随机有向图（无重边、无自环）。 */
function randomDirectedEdges(rng: Rng, n: number, m: number): ref.Edge[] {
  const maxPairs = n * (n - 1);
  if (m > maxPairs) throw new Error(`有向边过多：${m} > ${maxPairs}`);
  const seen = new Set<string>();
  const edges: ref.Edge[] = [];
  let guard = 0;
  while (edges.length < m && guard < 400) {
    guard++;
    const u = rng.int(0, n - 1);
    const v = rng.int(0, n - 1);
    if (u === v) continue;
    const key = `${u}>${v}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push({ u, v, w: rng.int(1, 9) });
  }
  if (edges.length !== m) throw new Error('有向边生成失败');
  return edges;
}

function edgeInput(edges: readonly ref.Edge[]): string {
  return edges.map((e) => `${e.u} ${e.v} ${e.w}`).join('\n');
}

/** 校验最小生成树输出：n-1 条边、连通无环、每条边来自输入、总权值等于独立 Kruskal。 */
function checkMst(actual: string, n: number, inputEdges: readonly ref.Edge[]): string | null {
  const parsed = ref.parseEdgeLines(actual);
  const totalLines = parsed.other.filter((line) => line.startsWith('total ='));
  const stray = parsed.other.filter((line) => !line.startsWith('total ='));
  if (stray.length > 0) return `无法解析的输出行：${stray.join(' | ')}`;
  if (totalLines.length !== 1) return `应恰好有一行 total =，实际 ${totalLines.length} 行`;
  const totalMatch = /^total = (-?\d+)$/.exec(totalLines[0]);
  if (!totalMatch) return `total 行格式非法：${totalLines[0]}`;
  const total = Number(totalMatch[1]);

  if (parsed.edges.length !== n - 1) {
    return `生成树边数 ${parsed.edges.length}，期望 ${n - 1}`;
  }
  const expectedTotal = ref.kruskalMstWeight(n, inputEdges);
  if (!Number.isFinite(expectedTotal)) return '参考实现发现输入图不连通（用例生成错误）';
  if (total !== expectedTotal) return `MST 总权值 ${total}，独立 Kruskal 期望 ${expectedTotal}`;
  const printedSum = ref.sum(parsed.edges.map((e) => e.w));
  if (printedSum !== total) return `打印边权之和 ${printedSum} ≠ total ${total}`;

  const available = new Set(
    inputEdges.map((e) => `${Math.min(e.u, e.v)}-${Math.max(e.u, e.v)}-${e.w}`),
  );
  const dsu = new ref.DSU(n);
  for (const e of parsed.edges) {
    if (e.u < 0 || e.u >= n || e.v < 0 || e.v >= n) return `生成树边含非法顶点：${e.u}-${e.v}`;
    if (!available.has(`${Math.min(e.u, e.v)}-${Math.max(e.u, e.v)}-${e.w}`)) {
      return `生成树边 ${e.u}-${e.v}(${e.w}) 不在输入边表中`;
    }
    if (!dsu.union(e.u, e.v)) return `生成树出现环：加入 ${e.u}-${e.v} 时两端已连通`;
  }
  if (dsu.setCount() !== 1) return '生成树不连通';
  return null;
}

export const GRAPH_SPECS: Record<string, (rng: Rng) => AlgoCase[]> = {
  'graph/adj-matrix': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const m = rng.int(1, Math.min(8, (n * (n - 1)) / 2));
      const edges = randomUndirectedEdges(rng, n, m);
      const matrix = ref.undirectedMatrix(n, edges);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        expected: matrix.map((row) => row.join(' ')).join('\n'),
      });
    }
    return cases;
  },

  'graph/adj-list': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const m = rng.int(0, Math.min(8, (n * (n - 1)) / 2));
      const edges = randomUndirectedEdges(rng, n, m);
      const heads = ref.adjListHeadInsertion(n, edges);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        expected: ref.formatAdjList(heads),
      });
    }
    return cases;
  },

  'graph/bfs': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const m = rng.int(0, Math.min(8, (n * (n - 1)) / 2));
      const pairs = distinctPairs(rng, n, m);
      const order = ref.bfsOrder(n, pairs);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${pairs.map(([u, v]) => `${u} ${v}`).join('\n')}`,
        expected: ref.numsLine(order),
      });
    }
    return cases;
  },

  'graph/dfs': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 5);
      const m = rng.int(0, Math.min(8, (n * (n - 1)) / 2));
      const pairs = distinctPairs(rng, n, m);
      const order = ref.dfsOrder(n, pairs);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${pairs.map(([u, v]) => `${u} ${v}`).join('\n')}`,
        expected: ref.numsLine(order),
      });
    }
    return cases;
  },

  'graph/topological-sort': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const maxEdges = Math.min(8, (n * (n - 1)) / 2);
      const m = rng.int(1, Math.max(1, maxEdges));
      // 只在 i<j 之间连边，保证无环
      const candidates: ref.Pair[] = [];
      for (let u = 0; u < n; u++) {
        for (let v = u + 1; v < n; v++) candidates.push([u, v]);
      }
      const pairs = rng.sample(candidates, m);
      const hasCycle = false;
      cases.push({
        label: `DAG n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${pairs.map(([u, v]) => `${u} ${v}`).join('\n')}`,
        check: buildTopoCheck(n, pairs, hasCycle),
      });
    }
    // 额外一组有环输入：3 环
    const cyclic: ref.Pair[] = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];
    cases.push({
      label: '有环 3 顶点',
      input: `3 3\n${cyclic.map(([u, v]) => `${u} ${v}`).join('\n')}`,
      check: buildTopoCheck(3, cyclic, true),
    });
    return cases;
  },

  'graph/prim': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const maxEdges = Math.min(10, (n * (n - 1)) / 2);
      const m = rng.int(n - 1, Math.max(n - 1, maxEdges));
      const edges = connectedWeightedGraph(rng, n, m);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        check: (actual) => checkMst(actual, n, edges),
      });
    }
    return cases;
  },

  'graph/kruskal': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const maxEdges = Math.min(10, (n * (n - 1)) / 2);
      const m = rng.int(n - 1, Math.max(n - 1, maxEdges));
      const edges = connectedWeightedGraph(rng, n, m);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        check: (actual) => checkMst(actual, n, edges),
      });
    }
    return cases;
  },

  'graph/dijkstra': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      const m = rng.int(1, Math.min(8, n * (n - 1)));
      const edges = randomDirectedEdges(rng, n, m);
      const dist = ref.dijkstraDist(n, edges, 0);
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        expected: ref.numsLine(dist.map((d) => (Number.isFinite(d) ? d : 999))),
      });
    }
    return cases;
  },

  'graph/floyd': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 5);
      const m = rng.int(1, Math.min(7, n * (n - 1)));
      const edges = randomDirectedEdges(rng, n, m);
      // 用“每个源点跑一次 Dijkstra”作为独立全源最短路参考
      const matrix = ref.allPairsShortest(n, edges);
      const expected = matrix
        .map((row) => row.map((d) => (Number.isFinite(d) ? d : 999)).join(' '))
        .join('\n');
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        expected,
      });
    }
    return cases;
  },

  'graph/bellman-ford': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 5);
      // 随机拓扑序：边只能从靠前的顶点指向靠后的顶点，保证无负环
      const order = rng.shuffle(Array.from({ length: n }, (_, i) => i));
      const rank = new Map(order.map((vertex, index) => [vertex, index]));
      const candidates: ref.Pair[] = [];
      for (let u = 0; u < n; u++) {
        for (let v = 0; v < n; v++) {
          if (u === v) continue;
          if ((rank.get(u) as number) < (rank.get(v) as number)) candidates.push([u, v]);
        }
      }
      const m = rng.int(1, Math.min(10, candidates.length));
      const chosen = rng.sample(candidates, m);
      const edges = chosen.map(([u, v]) => ({ u, v, w: rng.int(-5, 9) }));
      const dist = ref.dagShortestDist(n, edges, 0);
      cases.push({
        label: `DAG n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${edgeInput(edges)}`,
        expected: ref.numsLine(dist.map((d) => (Number.isFinite(d) ? d : 9999))),
      });
    }
    return cases;
  },

  'graph/critical-path': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 6);
      // 主干 0→1→…→n-1 保证 0 是唯一源点且所有顶点可达
      const edges: ref.Edge[] = [];
      for (let i = 0; i + 1 < n; i++) edges.push({ u: i, v: i + 1, w: rng.int(1, 9) });
      const used = new Set(edges.map((e) => `${e.u}-${e.v}`));
      const extras: ref.Pair[] = [];
      for (let u = 0; u < n; u++) {
        for (let v = u + 2; v < n; v++) {
          if (!used.has(`${u}-${v}`)) extras.push([u, v]);
        }
      }
      const room = Math.max(0, Math.min(8 - edges.length, extras.length));
      const take = rng.int(0, room);
      for (const [u, v] of rng.sample(extras, take)) {
        edges.push({ u, v, w: rng.int(1, 9) });
      }
      const aoe = ref.aoe(n, edges);
      const expected = [
        `ve: ${ref.numsLine(aoe.ve)}`,
        `vl: ${ref.numsLine(aoe.vl)}`,
        `critical: ${aoe.crit.map((e) => `${e.u}-${e.v}`).join(' ')}`,
        `duration = ${aoe.duration}`,
      ].join('\n');
      cases.push({
        label: `n=${n}, m=${edges.length}, 第 ${round + 1} 组`,
        input: `${n} ${edges.length}\n${edgeInput(edges)}`,
        expected,
      });
    }
    return cases;
  },

  'graph/union-find': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(2, 7);
      const m = rng.int(0, 10);
      const pairs: ref.Pair[] = [];
      for (let i = 0; i < m; i++) pairs.push([rng.int(0, n - 1), rng.int(0, n - 1)]);
      const dsu = new ref.DSU(n);
      for (const [a, b] of pairs) dsu.union(a, b);
      const expectedRoots = dsu.rootOf();
      const expectedSets = dsu.setCount();
      cases.push({
        label: `n=${n}, m=${m}, 第 ${round + 1} 组`,
        input: `${n} ${m}\n${pairs.map(([a, b]) => `${a} ${b}`).join('\n')}`,
        check: (actual) => {
          const ls = actual.split('\n');
          const roots = ref.toInts(ls[0] ?? '');
          if (roots.length !== n) return `根数组长度 ${roots.length}，期望 ${n}`;
          const setsLine = ls[1] ?? '';
          const setsMatch = /^sets = (\d+)$/.exec(setsLine);
          if (!setsMatch) return `集合数行格式非法：${setsLine}`;
          const sets = Number(setsMatch[1]);
          if (sets !== expectedSets) return `集合数 ${sets}，独立并查集期望 ${expectedSets}`;
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              const sameContent = roots[i] === roots[j];
              const sameRef = expectedRoots[i] === expectedRoots[j];
              if (sameContent !== sameRef) {
                return `顶点 ${i},${j} 的连通关系不符：输出同根=${sameContent}，独立并查集同根=${sameRef}`;
              }
            }
          }
          return null;
        },
      });
    }
    return cases;
  },
};

/** 拓扑序合法性校验：顶点不重复、覆盖全部顶点（无环时）、所有边方向一致。 */
function buildTopoCheck(
  n: number,
  pairs: readonly ref.Pair[],
  expectCycle: boolean,
): (actual: string) => string | null {
  return (actual) => {
    const body = actual.replace(/^\n+/u, '');
    const rawLines = body.length === 0 ? [] : body.split('\n');
    const hasCycle = rawLines.includes('cycle');
    if (hasCycle !== expectCycle) return `环标记不符：期望 ${expectCycle}，实际 ${hasCycle}`;
    const sequence = ref.toInts(rawLines.filter((line) => line !== 'cycle').join(' '));
    if (new Set(sequence).size !== sequence.length) return `拓扑序存在重复顶点：${sequence.join(' ')}`;
    for (const vertex of sequence) {
      if (vertex < 0 || vertex >= n) return `拓扑序含非法顶点 ${vertex}`;
    }
    const position = new Map(sequence.map((vertex, index) => [vertex, index]));
    for (const [u, v] of pairs) {
      const pu = position.get(u);
      const pv = position.get(v);
      if (pu !== undefined && pv !== undefined && pu > pv) {
        return `边 ${u}→${v} 违反拓扑序（${u} 在 ${v} 之后）`;
      }
    }
    if (!expectCycle && sequence.length !== n) {
      return `拓扑序只覆盖 ${sequence.length}/${n} 个顶点`;
    }
    if (expectCycle && sequence.length >= n) return '有环输入却输出了全部顶点';
    return null;
  };
}
