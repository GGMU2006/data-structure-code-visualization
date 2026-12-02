/**
 * 新增算法的独立正确性验证。
 *
 * 范围（5 条）：
 * - dp/matrix-chain       矩阵链乘最小标量乘法次数
 * - dp/optimal-bst        最优二叉搜索树最小加权查找代价
 * - graph/max-flow        Edmonds-Karp 最大流
 * - graph/bipartite-match 二分图最大匹配（匈牙利）
 * - graph/euler-circuit   Hierholzer 欧拉回路 / 欧拉路径
 *
 * 方法：用 @engine/cinterp 的 runC 执行 content 里的 C 源码；用 `new-refs.ts` 中
 * 独立重写的 JS 参考实现（自顶向下 DP / 最小割枚举 / 暴力匹配 / 欧拉结构校验）
 * 对确定性随机输入（mulberry32）交叉验证，并解析 stdout 校验格式与内部一致性。
 * 断言失败统一打印算法 id、用例标签、输入、期望、实际（以及结构问题）。
 *
 * 输入规模遵守 C 源码的定长数组容量：
 * - matrix-chain: p[25] / dp[25][25]        → 本套件 n = 1..6
 * - optimal-bst:  f[25] / dp[25][25]        → 本套件 n = 1..5
 * - max-flow:     cap[6][6] / pre[6]/vis[6] → 本套件 n = 2..5
 * - bipartite:    adj[6][6] / matchL/R[6]   → 本套件左右各 1..4
 * - euler:        E[8] / S[9] / path[9]     → 本套件 n = 3..6、m ≤ 8
 */

import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import type { AlgorithmMeta, InputPreset } from '@content/catalog/types';
import { runC } from '@engine/cinterp';
import { mulberry32, seedFor, type Rng } from './algo-rng';
import { normalizeOutput } from './algo-support';
import * as ref from './new-refs';

// ===========================================================================
// 公共支撑：目录加载、执行、失败信息、stdout 解析
// ===========================================================================

interface LoadedAlgorithm {
  meta: AlgorithmMeta;
  presets: InputPreset[];
  defaultIndex: number;
}

function loadAlgorithm(id: string): LoadedAlgorithm {
  const meta = getAlgorithm(id);
  if (!meta) throw new Error(`新增算法未在目录中注册：${id}`);
  if (!meta.input || meta.input.presets.length === 0) {
    throw new Error(`新增算法缺少输入预设：${id}`);
  }
  return {
    meta,
    presets: meta.input.presets,
    defaultIndex: meta.input.defaultIndex ?? 0,
  };
}

const MATRIX_CHAIN = loadAlgorithm('dp/matrix-chain');
const OPTIMAL_BST = loadAlgorithm('dp/optimal-bst');
const MAX_FLOW = loadAlgorithm('graph/max-flow');
const BIPARTITE_MATCH = loadAlgorithm('graph/bipartite-match');
const EULER_CIRCUIT = loadAlgorithm('graph/euler-circuit');

const ALL = [MATRIX_CHAIN, OPTIMAL_BST, MAX_FLOW, BIPARTITE_MATCH, EULER_CIRCUIT];

const stats = {
  total: 0,
  byAlgorithm: new Map<string, number>(),
};

/** 执行一条算法并返回归一化 stdout；任何引擎错误 / 轨迹截断都带上完整上下文抛出。 */
function runCase(meta: AlgorithmMeta, label: string, stdin: string): string {
  stats.total += 1;
  stats.byAlgorithm.set(meta.id, (stats.byAlgorithm.get(meta.id) ?? 0) + 1);

  const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
  const context = `算法 ${meta.id}（${meta.title}）· ${label}\n输入:\n${stdin}`;

  let trace: ReturnType<typeof runC>;
  try {
    trace = runC({ files, entry: meta.entry, stdin });
  } catch (error) {
    throw new Error(`${context}\n执行失败（引擎抛异常）：${(error as Error).message}`);
  }
  if (trace.error) {
    throw new Error(
      `${context}\n执行失败：${trace.error.file}:${trace.error.line} ${trace.error.message}`,
    );
  }
  if (trace.meta.truncated) {
    throw new Error(
      `${context}\n执行失败：轨迹被截断（${trace.meta.limitsHit ?? '未知预算'}），stdout 可能不完整`,
    );
  }
  let output = '';
  for (const step of trace.steps) if (step.out) output += step.out;
  return normalizeOutput(output);
}

function describeFailure(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  expected: string,
  actual: string,
  problem?: string,
): string {
  const lines = [
    `算法 ${meta.id}（${meta.title}）· ${label}`,
    `输入:\n${stdin}`,
    `期望:\n${expected}`,
    `实际:\n${actual || '（空输出）'}`,
  ];
  if (problem) lines.push(`问题：${problem}`);
  return lines.join('\n');
}

function fail(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  expected: string,
  actual: string,
  problem?: string,
): never {
  throw new Error(describeFailure(meta, label, stdin, expected, actual, problem));
}

function assertNumber(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  expected: number,
  actual: number,
  problem?: string,
): void {
  if (actual !== expected) fail(meta, label, stdin, String(expected), String(actual), problem);
}

function assertText(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  expected: string,
  actual: string,
  problem?: string,
): void {
  if (actual !== expected) fail(meta, label, stdin, expected, actual, problem);
}

function readIntegers(text: string, context: string): number[] {
  const tokens = text.trim().split(/\s+/u).filter((token) => token.length > 0);
  return tokens.map((token) => {
    if (!/^-?\d+$/u.test(token)) {
      throw new Error(`${context} 含非整数内容：${JSON.stringify(token)}`);
    }
    return Number.parseInt(token, 10);
  });
}

function parseSingleInteger(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  output: string,
): number {
  const text = output.trim();
  if (!/^-?\d+$/u.test(text)) {
    fail(meta, label, stdin, '一个十进制整数', output, 'stdout 不是单个整数');
  }
  return Number.parseInt(text, 10);
}

interface MatrixChainInput {
  n: number;
  dims: number[];
}

function parseMatrixChainInput(text: string, context: string): MatrixChainInput {
  const values = readIntegers(text, context);
  const n = values[0];
  if (!Number.isInteger(n) || n < 0) throw new Error(`${context} 的 n 非法：${values[0]}`);
  if (values.length !== 1 + (n + 1)) {
    throw new Error(`${context} 应为 n 后跟 n+1 个维度，实际读到 ${values.length} 个整数`);
  }
  return { n, dims: values.slice(1) };
}

interface OptimalBstInput {
  n: number;
  freq: number[];
}

function parseOptimalBstInput(text: string, context: string): OptimalBstInput {
  const values = readIntegers(text, context);
  const n = values[0];
  if (!Number.isInteger(n) || n < 0) throw new Error(`${context} 的 n 非法：${values[0]}`);
  if (values.length !== n + 1) {
    throw new Error(`${context} 应为 n 后跟 n 个频率，实际读到 ${values.length} 个整数`);
  }
  return { n, freq: values.slice(1) };
}

interface MaxFlowInput {
  n: number;
  s: number;
  t: number;
  edges: ref.DirectedEdge[];
}

function parseMaxFlowInput(text: string, context: string): MaxFlowInput {
  const values = readIntegers(text, context);
  if (values.length < 4) throw new Error(`${context} 至少需要 n m s t 四个整数`);
  const [n, m, s, t] = values;
  if (values.length !== 4 + 3 * m) {
    throw new Error(`${context} 应为 n m s t 后跟 3m 个数，实际读到 ${values.length} 个整数`);
  }
  const edges: ref.DirectedEdge[] = [];
  for (let i = 0; i < m; i++) {
    edges.push({ u: values[4 + 3 * i], v: values[5 + 3 * i], cap: values[6 + 3 * i] });
  }
  return { n, s, t, edges };
}

interface BipartiteInput {
  n: number;
  m: number;
  edges: Array<{ u: number; v: number }>;
  adj: boolean[][];
}

function parseBipartiteInput(text: string, context: string): BipartiteInput {
  const values = readIntegers(text, context);
  if (values.length < 3) throw new Error(`${context} 至少需要 n m e 三个整数`);
  const [n, m, e] = values;
  if (values.length !== 3 + 2 * e) {
    throw new Error(`${context} 应为 n m e 后跟 2e 个数，实际读到 ${values.length} 个整数`);
  }
  const edges: Array<{ u: number; v: number }> = [];
  const adj = Array.from({ length: n }, () => new Array<boolean>(m).fill(false));
  for (let i = 0; i < e; i++) {
    const u = values[3 + 2 * i];
    const v = values[4 + 2 * i];
    if (u < 0 || u >= n || v < 0 || v >= m) {
      throw new Error(`${context} 的边 ${u}-${v} 超出 ${n}×${m} 的左右部范围`);
    }
    edges.push({ u, v });
    adj[u][v] = true;
  }
  return { n, m, edges, adj };
}

interface EulerInput {
  n: number;
  m: number;
  edges: ref.UndirectedEdge[];
}

function parseEulerInput(text: string, context: string): EulerInput {
  const values = readIntegers(text, context);
  if (values.length < 2) throw new Error(`${context} 至少需要 n m 两个整数`);
  const [n, m] = values;
  if (values.length !== 2 + 2 * m) {
    throw new Error(`${context} 应为 n m 后跟 2m 个数，实际读到 ${values.length} 个整数`);
  }
  const edges: ref.UndirectedEdge[] = [];
  for (let i = 0; i < m; i++) {
    const u = values[2 + 2 * i];
    const v = values[3 + 2 * i];
    if (u < 0 || u >= n || v < 0 || v >= n) {
      throw new Error(`${context} 的边 ${u}-${v} 超出顶点范围 [0, ${n - 1}]`);
    }
    edges.push({ u, v });
  }
  return { n, m, edges };
}

interface MaxFlowOutput {
  augments: number[];
  maxflow: number;
}

function parseMaxFlowOutput(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  output: string,
): MaxFlowOutput {
  const lines = output === '' ? [] : output.split('\n');
  if (lines.length === 0) fail(meta, label, stdin, '若干 `augment k` 行和一行 `maxflow = k`', output);
  const last = /^maxflow = (\d+)$/u.exec(lines[lines.length - 1]);
  if (!last) {
    fail(meta, label, stdin, '最后一行是 `maxflow = k`', output, '最后一行格式不符合预期');
  }
  const augments: number[] = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const match = /^augment (\d+)$/u.exec(lines[i]);
    if (!match) {
      fail(meta, label, stdin, '除最后一行外均为 `augment k`', output, `第 ${i + 1} 行格式不符合预期`);
    }
    augments.push(Number.parseInt(match[1], 10));
  }
  return { augments, maxflow: Number.parseInt(last[1], 10) };
}

interface MatchingOutput {
  declared: number;
  pairs: Array<[number, number]>;
}

function parseMatchingOutput(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  output: string,
): MatchingOutput {
  const lines = output === '' ? [] : output.split('\n');
  if (lines.length === 0) fail(meta, label, stdin, '首行 `match = k`，随后若干 `Lx - Ry` 行', output);
  const head = /^match = (\d+)$/u.exec(lines[0]);
  if (!head) {
    fail(meta, label, stdin, '首行 `match = k`', output, '首行格式不符合预期');
  }
  const pairs: Array<[number, number]> = [];
  for (let i = 1; i < lines.length; i++) {
    const match = /^L(\d+) - R(\d+)$/u.exec(lines[i]);
    if (!match) {
      fail(meta, label, stdin, '匹配行格式 `Lx - Ry`', output, `第 ${i + 1} 行格式不符合预期`);
    }
    pairs.push([Number.parseInt(match[1], 10), Number.parseInt(match[2], 10)]);
  }
  return { declared: Number.parseInt(head[1], 10), pairs };
}

type EulerOutput =
  | { kind: 'none' }
  | { kind: 'trail'; sequence: number[] };

function parseEulerOutput(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  output: string,
): EulerOutput {
  if (output === 'no euler path') return { kind: 'none' };
  if (output.length === 0) {
    fail(meta, label, stdin, '欧拉路顶点序列或 `no euler path`', output, 'stdout 为空');
  }
  const sequence = output
    .split(/\s+/u)
    .filter((token) => token.length > 0)
    .map((token) => {
      if (!/^-?\d+$/u.test(token)) {
        fail(meta, label, stdin, '空格分隔的顶点编号', output, `无法解析 token ${JSON.stringify(token)}`);
      }
      return Number.parseInt(token, 10);
    });
  return { kind: 'trail', sequence };
}

function validateMaxFlow(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  output: string,
  expected: number,
): void {
  const parsed = parseMaxFlowOutput(meta, label, stdin, output);
  if (parsed.maxflow !== expected) {
    fail(meta, label, stdin, `maxflow = ${expected}`, output, `最大流与参考实现 ${expected} 不一致`);
  }
  let sum = 0;
  for (const [index, add] of parsed.augments.entries()) {
    if (!Number.isInteger(add) || add <= 0) {
      fail(meta, label, stdin, '每条增广路的流量为正整数', output, `第 ${index + 1} 条增广流量为 ${add}`);
    }
    sum += add;
  }
  if (sum !== parsed.maxflow) {
    fail(
      meta,
      label,
      stdin,
      `各次增广流量之和 = maxflow = ${parsed.maxflow}`,
      output,
      `增广流量之和 ${sum} 与 maxflow ${parsed.maxflow} 不一致`,
    );
  }
}

function validateMatching(
  meta: AlgorithmMeta,
  label: string,
  stdin: string,
  output: string,
  expected: number,
  leftCount: number,
  rightCount: number,
  adj: readonly boolean[][],
): void {
  const parsed = parseMatchingOutput(meta, label, stdin, output);
  if (parsed.declared !== expected) {
    fail(meta, label, stdin, `match = ${expected}`, output, `匹配数与参考最大匹配 ${expected} 不一致`);
  }
  if (parsed.pairs.length !== parsed.declared) {
    fail(
      meta,
      label,
      stdin,
      `恰好输出 ${parsed.declared} 条匹配边`,
      output,
      `实际输出 ${parsed.pairs.length} 条匹配边`,
    );
  }
  const usedLeft = new Set<number>();
  const usedRight = new Set<number>();
  for (const [left, right] of parsed.pairs) {
    if (left < 0 || left >= leftCount || right < 0 || right >= rightCount) {
      fail(meta, label, stdin, '匹配边端点都在左右部编号范围内', output, `越界匹配边 L${left} - R${right}`);
    }
    if (!adj[left]?.[right]) {
      fail(meta, label, stdin, '每条匹配边都必须存在于输入图中', output, `L${left} - R${right} 不是输入边`);
    }
    if (usedLeft.has(left)) fail(meta, label, stdin, '每个左点至多匹配一次', output, `左点 ${left} 重复出现`);
    if (usedRight.has(right)) fail(meta, label, stdin, '每个右点至多匹配一次', output, `右点 ${right} 重复出现`);
    usedLeft.add(left);
    usedRight.add(right);
  }
}

// ===========================================================================
// 用例生成器（全部使用确定性 mulberry32 种子）
// ===========================================================================

interface IntCase {
  label: string;
  stdin: string;
  expected: number;
}

interface FlowCase {
  label: string;
  stdin: string;
  n: number;
  edges: ref.DirectedEdge[];
  ek: number;
  minCut: number;
}

interface MatchCase {
  label: string;
  stdin: string;
  n: number;
  m: number;
  adj: boolean[][];
  expected: number;
}

interface EulerCase {
  label: string;
  stdin: string;
  n: number;
  edges: ref.UndirectedEdge[];
}

function buildMatrixChainCases(rng: Rng): IntCase[] {
  const cases: IntCase[] = [];
  for (let i = 0; i < 30; i++) {
    const n = rng.int(3, 6);
    const dims = Array.from({ length: n + 1 }, () => rng.int(1, 20));
    cases.push({
      label: `随机第 ${i + 1} 组（${n} 个矩阵）`,
      stdin: `${n}\n${dims.join(' ')}`,
      expected: ref.matrixChainMinCost(dims),
    });
  }
  return cases;
}

function buildOptimalBstCases(rng: Rng): IntCase[] {
  const cases: IntCase[] = [];
  for (let i = 0; i < 30; i++) {
    const n = rng.int(1, 5);
    const freq = Array.from({ length: n }, () => rng.int(1, 20));
    cases.push({
      label: `随机第 ${i + 1} 组（${n} 个关键字）`,
      stdin: `${n}\n${freq.join(' ')}`,
      expected: ref.optimalBstMinCost(freq),
    });
  }
  return cases;
}

function flowStdin(n: number, s: number, t: number, edges: readonly ref.DirectedEdge[]): string {
  const header = `${n} ${edges.length} ${s} ${t}`;
  return edges.length === 0
    ? header
    : `${header}\n${edges.map((edge) => `${edge.u} ${edge.v} ${edge.cap}`).join('\n')}`;
}

function makeFlowCase(
  label: string,
  n: number,
  s: number,
  t: number,
  edges: ref.DirectedEdge[],
): FlowCase {
  return {
    label,
    stdin: flowStdin(n, s, t, edges),
    n,
    edges,
    ek: ref.maxFlowEdmondsKarp(n, edges, s, t),
    minCut: ref.maxFlowByMinCut(n, edges, s, t),
  };
}

function buildMaxFlowCases(rng: Rng): FlowCase[] {
  const cases: FlowCase[] = [];
  for (let i = 0; i < 30; i++) {
    const n = rng.int(2, 5);
    const m = rng.int(0, 9);
    const edges: ref.DirectedEdge[] = [];
    for (let j = 0; j < m; j++) {
      let u = rng.int(0, n - 1);
      let v = rng.int(0, n - 1);
      while (v === u) v = rng.int(0, n - 1);
      edges.push({ u, v, cap: rng.int(0, 9) });
    }
    cases.push(makeFlowCase(`随机第 ${i + 1} 组（n=${n}，m=${m}）`, n, 0, n - 1, edges));
  }
  return cases;
}

function bipartiteStdin(
  n: number,
  m: number,
  edges: ReadonlyArray<{ u: number; v: number }>,
): string {
  const header = `${n} ${m} ${edges.length}`;
  return edges.length === 0
    ? header
    : `${header}\n${edges.map((edge) => `${edge.u} ${edge.v}`).join('\n')}`;
}

function makeMatchCase(
  label: string,
  n: number,
  m: number,
  edges: Array<{ u: number; v: number }>,
): MatchCase {
  const adj = Array.from({ length: n }, () => new Array<boolean>(m).fill(false));
  for (const edge of edges) adj[edge.u][edge.v] = true;
  return {
    label,
    stdin: bipartiteStdin(n, m, edges),
    n,
    m,
    adj,
    expected: ref.maxBipartiteMatching(n, m, adj),
  };
}

function buildBipartiteCases(rng: Rng): MatchCase[] {
  const cases: MatchCase[] = [];
  for (let i = 0; i < 30; i++) {
    const n = rng.int(1, 4);
    const m = rng.int(1, 4);
    const edges: Array<{ u: number; v: number }> = [];
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < m; v++) {
        if (rng.bool(0.45)) edges.push({ u, v });
      }
    }
    cases.push(makeMatchCase(`随机第 ${i + 1} 组（${n} 左 × ${m} 右，${edges.length} 条边）`, n, m, edges));
  }
  return cases;
}

function eulerStdin(n: number, edges: readonly ref.UndirectedEdge[]): string {
  const header = `${n} ${edges.length}`;
  return edges.length === 0
    ? header
    : `${header}\n${edges.map((edge) => `${edge.u} ${edge.v}`).join('\n')}`;
}

/**
 * 生成随机连通、全偶度的无向图（保证 n 个顶点都在一个连通块里）：
 * 先随机生成一棵生成树保证连通，再给奇度点两两补边把所有度数变偶，
 * 最后可选地添加一个三角形（每个顶点度数 +2，不改变奇偶性）。
 * 数组容量 E[8]/S[9]/path[9] 要求 m ≤ 8。
 */
function randomEulerianGraph(rng: Rng): { n: number; edges: ref.UndirectedEdge[] } {
  for (let attempt = 0; attempt < 200; attempt++) {
    const n = rng.int(3, 6);
    const edges: ref.UndirectedEdge[] = [];
    for (let v = 1; v < n; v++) edges.push({ u: rng.int(0, v - 1), v });

    const degree = new Array<number>(n).fill(0);
    for (const edge of edges) {
      degree[edge.u] += 1;
      degree[edge.v] += 1;
    }
    const odd: number[] = [];
    for (let v = 0; v < n; v++) if (degree[v] % 2 === 1) odd.push(v);
    for (let i = 0; i < odd.length; i += 2) edges.push({ u: odd[i], v: odd[i + 1] });

    if (edges.length + 3 <= 8 && rng.bool(0.5)) {
      const [a, b, c] = rng.sample([...Array(n).keys()], 3);
      edges.push({ u: a, v: b }, { u: b, v: c }, { u: c, v: a });
    }
    if (edges.length > 8) continue;

    const analysis = ref.eulerAnalysis(n, edges);
    if (!analysis.feasible || analysis.odd.length !== 0) continue;
    return { n, edges };
  }
  throw new Error('无法生成全偶度的随机连通图（生成器错误）');
}

/** 从全偶度连通图删一条边：连通性不变（全偶度图无桥），恰好产生两个奇度点。 */
function removeOneEdge(
  rng: Rng,
  graph: { n: number; edges: ref.UndirectedEdge[] },
): { n: number; edges: ref.UndirectedEdge[] } {
  const index = rng.int(0, graph.edges.length - 1);
  return { n: graph.n, edges: graph.edges.filter((_, i) => i !== index) };
}

function buildEulerCases(rng: Rng): EulerCase[] {
  const cases: EulerCase[] = [];
  while (cases.length < 24) {
    const base = randomEulerianGraph(rng);
    const wantPath = cases.length % 2 === 1 && base.edges.length > 2;
    const graph = wantPath ? removeOneEdge(rng, base) : base;
    const analysis = ref.eulerAnalysis(graph.n, graph.edges);
    if (!analysis.feasible) throw new Error('欧拉图生成器产出了不可行用例');
    const mode = analysis.odd.length === 2 ? '欧拉路径' : '欧拉回路';
    cases.push({
      label: `随机第 ${cases.length + 1} 组（${mode}，n=${graph.n}，m=${graph.edges.length}）`,
      stdin: eulerStdin(graph.n, graph.edges),
      n: graph.n,
      edges: graph.edges,
    });
  }
  return cases;
}

function buildInvalidEulerCases(rng: Rng): EulerCase[] {
  const fixed: Array<Omit<EulerCase, 'stdin'>> = [
    {
      label: '无效：两个不相交三角形（全偶度但不连通）',
      n: 6,
      edges: [
        { u: 0, v: 1 },
        { u: 1, v: 2 },
        { u: 2, v: 0 },
        { u: 3, v: 4 },
        { u: 4, v: 5 },
        { u: 5, v: 3 },
      ],
    },
    {
      label: '无效：星形 K1,3（4 个奇度顶点）',
      n: 4,
      edges: [
        { u: 0, v: 1 },
        { u: 0, v: 2 },
        { u: 0, v: 3 },
      ],
    },
    {
      label: '无效：三角形 + 一条孤立边（2 个奇度点但不连通）',
      n: 5,
      edges: [
        { u: 0, v: 1 },
        { u: 1, v: 2 },
        { u: 2, v: 0 },
        { u: 3, v: 4 },
      ],
    },
  ];
  const cases: EulerCase[] = fixed.map((testCase) => ({
    ...testCase,
    stdin: eulerStdin(testCase.n, testCase.edges),
  }));

  // 随机连通但奇度点不是 0/2 的图：奇度判定直接输出提示。
  while (cases.length < 6) {
    const n = rng.int(4, 6);
    const edges: ref.UndirectedEdge[] = [];
    for (let v = 1; v < n; v++) edges.push({ u: rng.int(0, v - 1), v });
    if (edges.length < 8 && rng.bool(0.5)) {
      let u = rng.int(0, n - 1);
      let v = rng.int(0, n - 1);
      while (v === u) v = rng.int(0, n - 1);
      edges.push({ u, v });
    }
    if (edges.length > 8) continue;
    const analysis = ref.eulerAnalysis(n, edges);
    if (analysis.feasible) continue;
    cases.push({
      label: `无效：随机连通图（${analysis.reason}）`,
      stdin: eulerStdin(n, edges),
      n,
      edges,
    });
  }
  return cases;
}

const matrixChainCases = buildMatrixChainCases(mulberry32(seedFor('verify-new:dp/matrix-chain')));
const optimalBstCases = buildOptimalBstCases(mulberry32(seedFor('verify-new:dp/optimal-bst')));
const maxFlowCases = buildMaxFlowCases(mulberry32(seedFor('verify-new:graph/max-flow')));
const bipartiteCases = buildBipartiteCases(mulberry32(seedFor('verify-new:graph/bipartite-match')));
const eulerCases = buildEulerCases(mulberry32(seedFor('verify-new:graph/euler-circuit')));
const invalidEulerCases = buildInvalidEulerCases(mulberry32(seedFor('verify-new:graph/euler-circuit:invalid')));

// ===========================================================================
// dp/matrix-chain
// ===========================================================================

describe('新增算法验证 · dp/matrix-chain（矩阵链乘）', () => {
  const { meta } = MATRIX_CHAIN;

  it(`随机交叉验证（${matrixChainCases.length} 组：3–6 个矩阵，维度 1–20）`, () => {
    for (const testCase of matrixChainCases) {
      const output = runCase(meta, testCase.label, testCase.stdin);
      const actual = parseSingleInteger(meta, testCase.label, testCase.stdin, output);
      assertNumber(meta, testCase.label, testCase.stdin, testCase.expected, actual);
    }
  });

  it('边界：单矩阵 / n=2 / 极端维度', () => {
    const boundary = [
      { n: 1, dims: [7, 7] },
      { n: 2, dims: [1, 1, 1] },
      { n: 2, dims: [20, 20, 20] },
      { n: 6, dims: new Array<number>(7).fill(20) },
      { n: 6, dims: [1, 2, 3, 4, 5, 6, 7] },
    ];
    for (const [index, testCase] of boundary.entries()) {
      const label = `边界第 ${index + 1} 组（n=${testCase.n}）`;
      const stdin = `${testCase.n}\n${testCase.dims.join(' ')}`;
      const output = runCase(meta, label, stdin);
      const actual = parseSingleInteger(meta, label, stdin, output);
      assertNumber(meta, label, stdin, ref.matrixChainMinCost(testCase.dims), actual);
    }
  });

  it('meta 预设冒烟（含默认预设 expectedOutput 一致性）', () => {
    expect(MATRIX_CHAIN.presets.length).toBeGreaterThan(0);
    for (const [index, preset] of MATRIX_CHAIN.presets.entries()) {
      const label = `预设「${preset.name}」`;
      const parsed = parseMatrixChainInput(preset.text, label);
      const output = runCase(meta, label, preset.text);
      const actual = parseSingleInteger(meta, label, preset.text, output);
      assertNumber(meta, label, preset.text, ref.matrixChainMinCost(parsed.dims), actual);
      if (index === MATRIX_CHAIN.defaultIndex) {
        assertText(meta, label, preset.text, normalizeOutput(meta.expectedOutput), output);
      }
    }
  });
});

// ===========================================================================
// dp/optimal-bst
// ===========================================================================

describe('新增算法验证 · dp/optimal-bst（最优二叉搜索树）', () => {
  const { meta } = OPTIMAL_BST;

  it(`随机交叉验证（${optimalBstCases.length} 组：n ≤ 5，频率 1–20）`, () => {
    for (const testCase of optimalBstCases) {
      const output = runCase(meta, testCase.label, testCase.stdin);
      const actual = parseSingleInteger(meta, testCase.label, testCase.stdin, output);
      assertNumber(meta, testCase.label, testCase.stdin, testCase.expected, actual);
    }
  });

  it('边界：单关键字 / 等频 / 递增频率 / 最大频率', () => {
    const boundary = [
      { n: 1, freq: [7] },
      { n: 5, freq: [1, 1, 1, 1, 1] },
      { n: 5, freq: [1, 2, 3, 4, 5] },
      { n: 5, freq: [20, 20, 20, 20, 20] },
      { n: 5, freq: [1, 20, 1, 20, 1] },
    ];
    for (const [index, testCase] of boundary.entries()) {
      const label = `边界第 ${index + 1} 组（n=${testCase.n}）`;
      const stdin = `${testCase.n}\n${testCase.freq.join(' ')}`;
      const output = runCase(meta, label, stdin);
      const actual = parseSingleInteger(meta, label, stdin, output);
      assertNumber(meta, label, stdin, ref.optimalBstMinCost(testCase.freq), actual);
    }
  });

  it('meta 预设冒烟（含默认预设 expectedOutput 一致性）', () => {
    expect(OPTIMAL_BST.presets.length).toBeGreaterThan(0);
    for (const [index, preset] of OPTIMAL_BST.presets.entries()) {
      const label = `预设「${preset.name}」`;
      const parsed = parseOptimalBstInput(preset.text, label);
      const output = runCase(meta, label, preset.text);
      const actual = parseSingleInteger(meta, label, preset.text, output);
      assertNumber(meta, label, preset.text, ref.optimalBstMinCost(parsed.freq), actual);
      if (index === OPTIMAL_BST.defaultIndex) {
        assertText(meta, label, preset.text, normalizeOutput(meta.expectedOutput), output);
      }
    }
  });
});

// ===========================================================================
// graph/max-flow
// ===========================================================================

describe('新增算法验证 · graph/max-flow（Edmonds-Karp 最大流）', () => {
  const { meta } = MAX_FLOW;

  function checkFlowCase(testCase: FlowCase): void {
    if (testCase.ek !== testCase.minCut) {
      throw new Error(
        `参考实现自检失败：${testCase.label} 的 EK=${testCase.ek} 与最小割=${testCase.minCut} 不一致\n输入:\n${testCase.stdin}`,
      );
    }
    const output = runCase(meta, testCase.label, testCase.stdin);
    validateMaxFlow(meta, testCase.label, testCase.stdin, output, testCase.ek);
  }

  it(`随机交叉验证（${maxFlowCases.length} 组：n=2–5，容量 0–9，允许重边）`, () => {
    for (const testCase of maxFlowCases) checkFlowCase(testCase);
  });

  it('边界：无边 / 汇点不可达 / 重边 / 全零容量 / 直接边 / 需要反向边', () => {
    const boundary: FlowCase[] = [
      makeFlowCase('边界：没有边', 2, 0, 1, []),
      makeFlowCase('边界：汇点不可达', 3, 0, 2, [{ u: 0, v: 1, cap: 5 }]),
      makeFlowCase('边界：重边容量累加', 2, 0, 1, [
        { u: 0, v: 1, cap: 4 },
        { u: 0, v: 1, cap: 5 },
      ]),
      makeFlowCase('边界：容量全为 0', 3, 0, 2, [
        { u: 0, v: 1, cap: 0 },
        { u: 1, v: 2, cap: 0 },
        { u: 0, v: 2, cap: 0 },
      ]),
      makeFlowCase('边界：源点到汇点的直接边', 2, 0, 1, [{ u: 0, v: 1, cap: 9 }]),
      makeFlowCase('边界：需要走反向边反悔的小图', 3, 0, 2, [
        { u: 0, v: 1, cap: 1 },
        { u: 1, v: 2, cap: 1 },
        { u: 0, v: 2, cap: 1 },
      ]),
    ];
    for (const testCase of boundary) checkFlowCase(testCase);
  });

  it('meta 预设冒烟（含默认预设 expectedOutput 一致性）', () => {
    expect(MAX_FLOW.presets.length).toBeGreaterThan(0);
    for (const [index, preset] of MAX_FLOW.presets.entries()) {
      const label = `预设「${preset.name}」`;
      const parsed = parseMaxFlowInput(preset.text, label);
      // 默认预设有明确的 expectedOutput（增广序列固定），先做一次逐字对比。
      const output = runCase(meta, label, preset.text);
      validateMaxFlow(
        meta,
        label,
        preset.text,
        output,
        ref.maxFlowEdmondsKarp(parsed.n, parsed.edges, parsed.s, parsed.t),
      );
      if (index === MAX_FLOW.defaultIndex) {
        assertText(meta, label, preset.text, normalizeOutput(meta.expectedOutput), output);
      }
    }
  });
});

// ===========================================================================
// graph/bipartite-match
// ===========================================================================

describe('新增算法验证 · graph/bipartite-match（匈牙利最大匹配）', () => {
  const { meta } = BIPARTITE_MATCH;

  function checkMatchCase(testCase: MatchCase): void {
    const output = runCase(meta, testCase.label, testCase.stdin);
    validateMatching(
      meta,
      testCase.label,
      testCase.stdin,
      output,
      testCase.expected,
      testCase.n,
      testCase.m,
      testCase.adj,
    );
  }

  it(`随机交叉验证（${bipartiteCases.length} 组：左右各 1–4，边随机）`, () => {
    for (const testCase of bipartiteCases) checkMatchCase(testCase);
  });

  it('边界：无匹配边 / 完全二分图 / 共享右点 / 对角匹配', () => {
    const boundary: MatchCase[] = [
      makeMatchCase('边界：没有任何匹配边', 2, 2, []),
      makeMatchCase(
        '边界：K4,4 完全二分图',
        4,
        4,
        Array.from({ length: 16 }, (_, index) => ({ u: Math.floor(index / 4), v: index % 4 })),
      ),
      makeMatchCase('边界：所有左点只连 R0', 3, 2, [
        { u: 0, v: 0 },
        { u: 1, v: 0 },
        { u: 2, v: 0 },
      ]),
      makeMatchCase('边界：对角匹配', 3, 3, [
        { u: 0, v: 0 },
        { u: 1, v: 1 },
        { u: 2, v: 2 },
      ]),
      makeMatchCase('边界：单个左点单个右点', 1, 1, [{ u: 0, v: 0 }]),
    ];
    for (const testCase of boundary) checkMatchCase(testCase);
  });

  it('meta 预设冒烟（含默认预设 expectedOutput 一致性）', () => {
    expect(BIPARTITE_MATCH.presets.length).toBeGreaterThan(0);
    for (const [index, preset] of BIPARTITE_MATCH.presets.entries()) {
      const label = `预设「${preset.name}」`;
      const parsed = parseBipartiteInput(preset.text, label);
      const output = runCase(meta, label, preset.text);
      validateMatching(
        meta,
        label,
        preset.text,
        output,
        ref.maxBipartiteMatching(parsed.n, parsed.m, parsed.adj),
        parsed.n,
        parsed.m,
        parsed.adj,
      );
      if (index === BIPARTITE_MATCH.defaultIndex) {
        assertText(meta, label, preset.text, normalizeOutput(meta.expectedOutput), output);
      }
    }
  });
});

// ===========================================================================
// graph/euler-circuit
// ===========================================================================

describe('新增算法验证 · graph/euler-circuit（Hierholzer 欧拉路）', () => {
  const { meta } = EULER_CIRCUIT;

  it(`随机欧拉回路 / 欧拉路径（${eulerCases.length} 组，m ≤ 8）`, () => {
    for (const testCase of eulerCases) {
      const analysis = ref.eulerAnalysis(testCase.n, testCase.edges);
      if (!analysis.feasible) {
        throw new Error(`用例构造错误：${testCase.label} 的参考判定不可行`);
      }
      const output = runCase(meta, testCase.label, testCase.stdin);
      if (output === 'no euler path') {
        fail(
          meta,
          testCase.label,
          testCase.stdin,
          '一条覆盖全部边的欧拉路',
          output,
          '参考判定存在欧拉路，但算法输出无解',
        );
      }
      const parsed = parseEulerOutput(meta, testCase.label, testCase.stdin, output);
      if (parsed.kind !== 'trail') {
        fail(meta, testCase.label, testCase.stdin, '欧拉路顶点序列', output);
      }
      const problem = ref.checkEulerTrail(parsed.sequence, testCase.n, testCase.edges);
      if (problem) {
        fail(
          meta,
          testCase.label,
          testCase.stdin,
          `一条恰好走过每条边一次的连续序列（${testCase.edges.length + 1} 个顶点）`,
          output,
          problem,
        );
      }

      const first = parsed.sequence[0];
      const last = parsed.sequence[parsed.sequence.length - 1];
      if (analysis.odd.length === 2) {
        const expectedEnds = [...analysis.odd].sort((a, b) => a - b);
        const actualEnds = [first, last].sort((a, b) => a - b);
        if (expectedEnds[0] !== actualEnds[0] || expectedEnds[1] !== actualEnds[1]) {
          fail(
            meta,
            testCase.label,
            testCase.stdin,
            `起点与终点恰好是两个奇度点 ${expectedEnds.join(' / ')}`,
            output,
            `实际起点 ${first}、终点 ${last}`,
          );
        }
      } else if (first !== last) {
        fail(
          meta,
          testCase.label,
          testCase.stdin,
          '欧拉回路：起点与终点相同',
          output,
          `实际起点 ${first}、终点 ${last}`,
        );
      }
    }
  });

  it(`不存在欧拉路时输出提示（${invalidEulerCases.length} 组）`, () => {
    for (const testCase of invalidEulerCases) {
      const analysis = ref.eulerAnalysis(testCase.n, testCase.edges);
      if (analysis.feasible) throw new Error(`用例构造错误：${testCase.label} 的参考判定可行`);
      const output = runCase(meta, testCase.label, testCase.stdin);
      assertText(
        meta,
        testCase.label,
        testCase.stdin,
        'no euler path',
        output,
        `参考判定不可行：${analysis.reason}`,
      );
    }
  });

  it('meta 预设冒烟（含默认预设 expectedOutput 一致性）', () => {
    expect(EULER_CIRCUIT.presets.length).toBeGreaterThan(0);
    for (const [index, preset] of EULER_CIRCUIT.presets.entries()) {
      const label = `预设「${preset.name}」`;
      const parsed = parseEulerInput(preset.text, label);
      const analysis = ref.eulerAnalysis(parsed.n, parsed.edges);
      const output = runCase(meta, label, preset.text);
      if (!analysis.feasible) {
        assertText(meta, label, preset.text, 'no euler path', output, analysis.reason);
        continue;
      }
      if (output === 'no euler path') {
        fail(meta, label, preset.text, '一条覆盖全部边的欧拉路', output, '参考判定可行');
      }
      const parsedOutput = parseEulerOutput(meta, label, preset.text, output);
      if (parsedOutput.kind !== 'trail') {
        fail(meta, label, preset.text, '欧拉路顶点序列', output);
      }
      const problem = ref.checkEulerTrail(parsedOutput.sequence, parsed.n, parsed.edges);
      if (problem) {
        fail(meta, label, preset.text, '一条恰好走过每条边一次的连续序列', output, problem);
      }
      if (index === EULER_CIRCUIT.defaultIndex) {
        assertText(meta, label, preset.text, normalizeOutput(meta.expectedOutput), output);
      }
    }
  });
});

// ===========================================================================
// 覆盖统计
// ===========================================================================

describe('新增算法验证 · 覆盖统计', () => {
  it('5 条新增算法全部覆盖且用例数达标', () => {
    const lines = [`[verify-new] 共执行 ${stats.total} 组用例`];
    for (const { meta } of ALL) {
      const count = stats.byAlgorithm.get(meta.id) ?? 0;
      lines.push(`[verify-new] ${meta.id}：${count} 组`);
    }
    // eslint-disable-next-line no-console
    console.log(lines.join('\n'));

    expect(stats.byAlgorithm.size, '应有 5 条新增算法被验证').toBe(5);
    for (const { meta } of ALL) {
      expect(stats.byAlgorithm.get(meta.id) ?? 0, `${meta.id} 的用例数`).toBeGreaterThanOrEqual(20);
    }
    expect(stats.total, '总用例数').toBeGreaterThanOrEqual(150);
  });
});
