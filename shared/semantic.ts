/** 1.4 G0：图/树逻辑模型与三种存图/两种存树适配的最小共享层。 */

export interface GraphNode {
  id: string;
  label: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  directed: boolean;
  weight?: { text: string; available: true } | { text: string; available: false };
  sourcePath?: string;
}

export interface GraphSnapshot {
  nodes: GraphNode[];
  edges: GraphEdge[];
  directed: boolean;
  complete: boolean;
  diagnostics: string[];
}

export interface GraphOptions {
  directed?: boolean;
  /** 0 是无边还是零权边；默认把 0 当无边。 */
  zeroIsEdge?: boolean;
  /** 矩阵中没有边的哨兵；默认 0 且 zeroIsEdge=false。 */
  noEdge?: number;
  /** 是否把对角线上的值当作自环；默认不把对角线当边。 */
  selfLoops?: boolean;
  labels?: string[];
}

function idOf(value: number): string {
  return String(value);
}

function edgeId(source: string, target: string): string {
  return `${source}->${target}`;
}

/** 邻接矩阵：只画 n 个有效顶点，不能按矩阵容量画。 */
export function graphFromMatrix(
  matrix: ReadonlyArray<ReadonlyArray<number>>,
  n: number,
  options: GraphOptions = {},
): GraphSnapshot {
  const directed = options.directed ?? true;
  const zeroIsEdge = options.zeroIsEdge ?? false;
  const noEdge = options.noEdge ?? (zeroIsEdge ? Number.NaN : 0);
  const selfLoops = options.selfLoops ?? false;
  const diagnostics: string[] = [];
  const nodes = Array.from({ length: Math.max(0, n) }, (_, index) => ({
    id: idOf(index),
    label: options.labels?.[index] ?? String(index),
  }));
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  for (let from = 0; from < nodes.length; from += 1) {
    const row = matrix[from] ?? [];
    for (let to = 0; to < nodes.length; to += 1) {
      const value = row[to];
      if (value === undefined) continue;
      const exists = !Number.isNaN(value) && value !== noEdge;
      if (!exists) continue;
      if (from === to && !selfLoops) continue;
      if (from === to) {
        edges.push({ id: edgeId(idOf(from), idOf(to)), source: idOf(from), target: idOf(to), directed, weight: { text: String(value), available: true } });
        continue;
      }
      const key = directed ? `${from}>${to}` : `${Math.min(from, to)}-${Math.max(from, to)}`;
      if (!directed && seen.has(key)) continue;
      seen.add(key);
      edges.push({ id: edgeId(idOf(from), idOf(to)), source: idOf(from), target: idOf(to), directed, weight: { text: String(value), available: true } });
    }
  }
  if (matrix.length > n) diagnostics.push(`矩阵有 ${matrix.length} 行，只画有效 ${n} 个顶点`);
  return { nodes, edges, directed, complete: true, diagnostics };
}

/** 邻接表：vector<vector<pair<to,weight>>>；空表保留孤立点。 */
export function graphFromAdjList(
  adjacency: ReadonlyArray<ReadonlyArray<readonly [number, number]>>,
  n: number,
  options: GraphOptions = {},
): GraphSnapshot {
  const directed = options.directed ?? true;
  const diagnostics: string[] = [];
  const nodes = Array.from({ length: Math.max(0, n) }, (_, index) => ({
    id: idOf(index),
    label: options.labels?.[index] ?? String(index),
  }));
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  for (let from = 0; from < n; from += 1) {
    for (const [to, weight] of adjacency[from] ?? []) {
      if (to < 0 || to >= n) {
        diagnostics.push(`边 ${from}->${to} 的目标越界`);
        continue;
      }
      const key = directed ? `${from}>${to}` : `${Math.min(from, to)}-${Math.max(from, to)}`;
      if (!directed && seen.has(key)) continue;
      seen.add(key);
      edges.push({ id: edgeId(idOf(from), idOf(to)), source: idOf(from), target: idOf(to), directed, weight: { text: String(weight), available: true } });
    }
  }
  return { nodes, edges, directed, complete: true, diagnostics };
}

export interface EdgeRecord {
  from: number;
  to: number;
  weight?: number;
}

/** 边表：显式 nodeCount 才能表达孤立点；没有顶点表时只画已知端点。 */
export function graphFromEdgeList(
  edgesInput: ReadonlyArray<EdgeRecord>,
  n: number,
  options: GraphOptions = {},
): GraphSnapshot {
  const directed = options.directed ?? true;
  const diagnostics: string[] = [];
  const nodeSet = new Set<number>();
  for (let index = 0; index < n; index += 1) nodeSet.add(index);
  for (const edge of edgesInput) {
    if (edge.from < 0 || edge.from >= n || edge.to < 0 || edge.to >= n) {
      diagnostics.push(`边 ${edge.from}->${edge.to} 的端点越界`);
      continue;
    }
    nodeSet.add(edge.from);
    nodeSet.add(edge.to);
  }
  const nodes = Array.from(nodeSet)
    .sort((a, b) => a - b)
    .map((index) => ({ id: idOf(index), label: options.labels?.[index] ?? String(index) }));
  const edges: GraphEdge[] = [];
  for (let index = 0; index < edgesInput.length; index += 1) {
    const edge = edgesInput[index];
    if (edge.from < 0 || edge.from >= n || edge.to < 0 || edge.to >= n) continue;
    edges.push({
      id: `${edge.from}->${edge.to}#${index}`,
      source: idOf(edge.from),
      target: idOf(edge.to),
      directed,
      weight: edge.weight === undefined ? undefined : { text: String(edge.weight), available: true },
    });
  }
  return { nodes, edges, directed, complete: n >= 0, diagnostics };
}

export interface TreeNode {
  id: string;
  label: string;
  left?: string;
  right?: string;
  children?: string[];
  parent?: string;
  thread?: { left?: string; right?: string };
}

export interface TreeSnapshot {
  roots: string[];
  nodes: TreeNode[];
  complete: boolean;
  diagnostics: string[];
}

export interface TreeRecord {
  id: number | string;
  value: number | string;
  left?: number | string | null;
  right?: number | string | null;
  children?: Array<number | string>;
}

/** 指针/对象式树：left/right 为空表示真实空孩子。 */
export function treeFromRecords(records: ReadonlyArray<TreeRecord>): TreeSnapshot {
  const diagnostics: string[] = [];
  const byId = new Map<string, TreeNode>();
  for (const record of records) {
    const id = String(record.id);
    if (byId.has(id)) diagnostics.push(`节点 id 重复：${id}`);
    byId.set(id, {
      id,
      label: String(record.value),
      left: record.left === null || record.left === undefined ? undefined : String(record.left),
      right: record.right === null || record.right === undefined ? undefined : String(record.right),
      children: record.children?.map(String),
    });
  }
  const childIds = new Set<string>();
  const parentCount = new Map<string, number>();
  for (const node of byId.values()) {
    for (const child of [node.left, node.right, ...(node.children ?? [])]) {
      if (!child) continue;
      if (!byId.has(child)) diagnostics.push(`节点 ${node.id} 引用了不存在的孩子 ${child}`);
      childIds.add(child);
      parentCount.set(child, (parentCount.get(child) ?? 0) + 1);
    }
  }
  for (const [child, count] of parentCount) {
    if (count > 1) diagnostics.push(`节点 ${child} 有多个父节点，可能共享子节点或不是树`);
  }
  const roots = [...byId.keys()].filter((id) => !childIds.has(id));
  if (roots.length === 0 && byId.size > 0) diagnostics.push('未找到根节点，可能存在环或所有节点都被作为孩子引用');
  return { roots, nodes: [...byId.values()], complete: diagnostics.length === 0, diagnostics };
}

/** 数组/节点池树：0/1 起点、有效 n、空下标与合法 0 值分开表达。 */
export function treeFromArrays(
  values: ReadonlyArray<number>,
  left: ReadonlyArray<number>,
  right: ReadonlyArray<number>,
  n: number,
  root: number,
  options: { base?: 0 | 1; empty?: number } = {},
): TreeSnapshot {
  const base = options.base ?? 0;
  const empty = options.empty ?? -1;
  const diagnostics: string[] = [];
  const nodes: TreeNode[] = [];
  const valid = (index: number): boolean => index >= base && index < n;
  for (let index = base; index < n; index += 1) {
    const leftChild = valid(left[index] ?? empty) ? String(left[index]) : undefined;
    const rightChild = valid(right[index] ?? empty) ? String(right[index]) : undefined;
    nodes.push({ id: String(index), label: String(values[index] ?? 0), left: leftChild, right: rightChild });
  }
  const childIds = new Set<string>();
  for (const node of nodes) {
    if (node.left) childIds.add(node.left);
    if (node.right) childIds.add(node.right);
  }
  if (root < base || root >= n) diagnostics.push(`根下标 ${root} 不在有效范围`);
  if (root >= base && root < n && childIds.has(String(root))) diagnostics.push(`根 ${root} 被其他节点当作孩子`);
  return { roots: valid(root) ? [String(root)] : [], nodes, complete: diagnostics.length === 0, diagnostics };
}
