import type { Obj, Trace, Val } from '@shared/trace';
import { createTraceView } from '@shared/trace';
import {
  graphFromAdjList,
  graphFromEdgeList,
  graphFromMatrix,
  treeFromRecords,
  type GraphSnapshot,
  type TreeSnapshot,
} from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';
import type { Scene } from '@shared/scene';

export type BindingEntry = 'course' | 'problem' | 'editor' | 'test';
export type BindingOrigin = 'trace' | 'native' | 'project';

export interface BindingSource {
  entry: BindingEntry;
  origin: BindingOrigin;
  runId: string;
  stepId: string;
  bindingId: string;
}

export interface GraphBinding {
  kind: 'graph';
  source: BindingSource;
  representation: 'matrix' | 'adjList' | 'edgeList';
  variable: string;
  n: number;
  directed: boolean;
  zeroIsEdge: boolean;
  noEdge: number;
  selfLoops: boolean;
  status: 'current' | 'historical';
  requestedStep: number;
  snapshot: GraphSnapshot;
}

export interface TreeBinding {
  kind: 'tree';
  source: BindingSource;
  variable: string;
  leftField: string;
  rightField: string;
  rootId: string;
  /** current=当前步对象；empty=当前步明确空根；historical=当前步无变量，显式回退历史 */
  status: 'current' | 'empty' | 'historical';
  requestedStep: number;
  snapshot: TreeSnapshot;
}

export type StructureBinding = GraphBinding | TreeBinding;

export interface GraphBindingOptions {
  entry: BindingEntry;
  origin?: BindingOrigin;
  runId: string;
  bindingId?: string;
  variableBindingId?: string;
  variable: string;
  representation?: 'matrix' | 'adjList' | 'edgeList';
  n?: number;
  directed?: boolean;
  zeroIsEdge?: boolean;
  noEdge?: number;
  selfLoops?: boolean;
  uField?: string;
  vField?: string;
  wField?: string;
}

export interface TreeBindingOptions {
  entry: BindingEntry;
  origin?: BindingOrigin;
  runId: string;
  bindingId?: string;
  variableBindingId?: string;
  variable: string;
  leftField?: string;
  rightField?: string;
}

function numeric(value: Val | undefined): number {
  if (!value || value.k !== 'prim') return 0;
  const parsed = Number(value.v);
  return Number.isFinite(parsed) ? parsed : 0;
}

function variableAt(trace: Trace, index: number, name: string, bindingId?: string) {
  const step = trace.steps[index];
  if (!step) return undefined;
  const candidates = step.frames.flatMap((frame, frameIndex) =>
    frame.vars
      .filter((variable) => variable.name === name && (bindingId === undefined || variable.bindingId === bindingId))
      .map((variable) => ({ variable, frameIndex })),
  );
  if (candidates.length === 0) return undefined;
  if (candidates.length === 1) return candidates[0].variable;
  const frameIndexes = new Set(candidates.map((item) => item.frameIndex));
  if (frameIndexes.size > 1) throw new Error(`第 ${index} 步变量 ${name} 在多个调用帧中出现，请指定 bindingId`);
  const deepest = Math.max(...candidates.map((item) => item.frameIndex));
  const atDeepest = candidates.filter((item) => item.frameIndex === deepest);
  const local = atDeepest.filter((item) => item.variable.scope === 'local');
  const pool = local.length > 0 ? local : atDeepest;
  if (pool.length > 1) {
    throw new Error(`第 ${index} 步变量 ${name} 存在多个同名绑定，请指定 bindingId`);
  }
  return pool[0].variable;
}

function variableObject(trace: Trace, index: number, name: string): Obj | undefined {
  const variable = variableAt(trace, index, name);
  if (!variable) return undefined;
  if (variable.val.k !== 'ref') return undefined;
  return createTraceView(trace).objectAt(index).get(variable.val.id);
}

function latestVariableObject(trace: Trace, index: number, name: string): { index: number; obj: Obj } | undefined {
  for (let cursor = Math.min(index, trace.steps.length - 1); cursor >= 0; cursor -= 1) {
    const obj = variableObject(trace, cursor, name);
    if (obj) return { index: cursor, obj };
  }
  return undefined;
}

function graphSource(runId: string, index: number, entry: BindingEntry, bindingId: string, origin: BindingOrigin): BindingSource {
  return { entry, origin, runId, stepId: `${runId}:${index}`, bindingId };
}

export function graphBindingFromTrace(trace: Trace, index: number, options: GraphBindingOptions): GraphBinding {
  const representation = options.representation ?? 'matrix';
  const variable = options.variable;
  const requested = variableAt(trace, index, variable, options.variableBindingId);
  if (requested && requested.val.k !== 'ref') throw new Error(`第 ${index} 步 ${variable} 不是可绑定的图对象`);
  if (requested && requested.val.k === 'ref') {
    const currentObject = createTraceView(trace).objectAt(index).get(requested.val.id);
    if (!currentObject) throw new Error(`第 ${index} 步对象不可读取或已失效：${variable}`);
  }
  const resolved = latestVariableObject(trace, index, variable);
  if (!resolved) throw new Error(`第 ${index} 步找不到图变量 ${variable}`);
  const obj = resolved.obj;
  const resolvedIndex = resolved.index;
  const bindingId = options.bindingId ?? `graph:${variable}`;
  const source = graphSource(options.runId, resolvedIndex, options.entry, bindingId, options.origin ?? 'trace');
  const directed = options.directed ?? false;
  if (representation === 'matrix') {
    const rows = obj.rows ?? [];
    const n = options.n ?? rows.length;
    const matrix = Array.from({ length: n }, (_, row) =>
      Array.from({ length: n }, (_, col) => numeric(rows[row]?.[col])),
    );
    if (matrix.length === 0) throw new Error(`第 ${index} 步 ${variable} 不是矩阵`);
    const snapshot = graphFromMatrix(matrix, n, {
      directed,
      zeroIsEdge: options.zeroIsEdge ?? false,
      noEdge: options.noEdge ?? 0,
      selfLoops: options.selfLoops ?? false,
    });
    for (const edge of snapshot.edges) {
      const raw = rows[Number(edge.source)]?.[Number(edge.target)];
      if (raw?.k === 'prim') edge.weight = { text: raw.v, available: true };
    }
    return {
      kind: 'graph',
      source,
      representation,
      variable,
      n,
      directed,
      zeroIsEdge: options.zeroIsEdge ?? false,
      noEdge: options.noEdge ?? 0,
      selfLoops: options.selfLoops ?? false,
      status: resolvedIndex === index ? 'current' : 'historical',
      requestedStep: index,
      snapshot,
    };
  }
  if (representation === 'adjList') {
    const rows = obj.rows ?? [];
    const n = options.n ?? rows.length;
    const extraDiagnostics: string[] = [];
    const adj = Array.from({ length: n }, (_, row) =>
      (rows[row] ?? []).map((value): [number, number] => {
        if (value.k !== 'prim' || !Number.isFinite(Number(value.v))) {
          extraDiagnostics.push(`邻接表第 ${row} 行含不可解析邻居`);
          return [-1, 1];
        }
        return [Number(value.v), 1];
      }),
    );
    return {
      kind: 'graph',
      source,
      representation,
      variable,
      n,
      directed,
      zeroIsEdge: options.zeroIsEdge ?? false,
      noEdge: options.noEdge ?? 0,
      selfLoops: options.selfLoops ?? false,
      status: resolvedIndex === index ? 'current' : 'historical',
      requestedStep: index,
      snapshot: (() => { const snapshot = graphFromAdjList(adj, n, { directed, selfLoops: options.selfLoops ?? false }); snapshot.diagnostics.push(...extraDiagnostics); return snapshot; })(),
    };
  }
  const elems = obj.elems ?? [];
  const records = elems
    .map((value) => (value.k === 'ref' ? createTraceView(trace).objectAt(resolvedIndex).get(value.id) : undefined))
    .filter((edge): edge is Obj => Boolean(edge?.fields))
    .map((edge) => {
      const fields = edge.fields ?? {};
      const weightField = options.wField ? fields[options.wField] : undefined;
      return {
        from: numeric(fields[options.uField ?? 'u']),
        to: numeric(fields[options.vField ?? 'v']),
        weight: weightField ? numeric(weightField) : undefined,
        weightText: weightField?.k === 'prim' ? weightField.v : undefined,
      };
    });
  const maxNode = records.reduce((max, edge) => Math.max(max, edge.from, edge.to), -1);
  const n = options.n ?? maxNode + 1;
  const snapshot = graphFromEdgeList(records, n, { directed, selfLoops: options.selfLoops ?? false });
  for (const edge of snapshot.edges) {
    const index = Number(edge.id.split('#').pop());
    const record = Number.isInteger(index) ? records[index] : undefined;
    if (record?.weightText !== undefined) edge.weight = { text: record.weightText, available: true };
  }
  return {
    kind: 'graph',
    source,
    representation,
    variable,
    n,
    directed,
    zeroIsEdge: options.zeroIsEdge ?? false,
    noEdge: options.noEdge ?? 0,
    selfLoops: options.selfLoops ?? false,
    status: resolvedIndex === index ? 'current' : 'historical',
    requestedStep: index,
    snapshot,
  };
}

export function treeBindingFromTrace(trace: Trace, index: number, options: TreeBindingOptions): TreeBinding {
  const variable = options.variable;
  const requested = variableAt(trace, index, variable, options.variableBindingId);
  const bindingId = options.bindingId ?? `tree:${variable}`;
  if (requested && requested.val.k !== 'ref') {
    const raw = requested.val.k === 'prim' ? requested.val.v.trim() : '';
    const isNull = raw === 'nullptr' || raw === 'NULL' || raw === '0' || raw === '0x0';
    if (!isNull) {
      throw new Error(`第 ${index} 步 ${variable} 不是树指针（当前值 ${raw || requested.val.k}）`);
    }
    return {
      kind: 'tree',
      source: graphSource(options.runId, index, options.entry, bindingId, options.origin ?? 'trace'),
      variable,
      leftField: options.leftField ?? 'left',
      rightField: options.rightField ?? 'right',
      rootId: '',
      status: 'empty',
      requestedStep: index,
      snapshot: treeFromRecords([]),
    };
  }
  if (requested && requested.val.k === 'ref') {
    const currentObject = createTraceView(trace).objectAt(index).get(requested.val.id);
    if (!currentObject) throw new Error(`第 ${index} 步对象不可读取或已失效：${variable}`);
  }
  const resolved = latestVariableObject(trace, index, variable);
  if (!resolved) throw new Error(`第 ${index} 步找不到树根 ${variable}`);
  const root = resolved.obj;
  const resolvedIndex = resolved.index;
  const inferredLeft = root.fields?.left ? 'left' : root.fields?.lchild ? 'lchild' : 'left';
  const inferredRight = root.fields?.right ? 'right' : root.fields?.rchild ? 'rchild' : 'right';
  const leftField = options.leftField ?? inferredLeft;
  const rightField = options.rightField ?? inferredRight;
  const view = createTraceView(trace);
  const objects = view.objectAt(resolvedIndex);
  const seen = new Set<number>();
  const records: Array<{ id: number; value: string; left: number | null; right: number | null }> = [];
  const walk = (obj: Obj | undefined): number | null => {
    if (!obj || seen.has(obj.id)) return null;
    seen.add(obj.id);
    const left = obj.fields?.[leftField];
    const right = obj.fields?.[rightField];
    const valueField = obj.fields?.val ?? obj.fields?.value ?? obj.fields?.data ?? obj.fields?.key;
    const value = valueField?.k === 'prim' ? valueField.v : String(obj.id);
    const id = obj.id;
    records.push({ id, value, left: null, right: null });
    const resolveChild = (child: Val | undefined): number | null => {
      if (child?.k !== 'ref') return null;
      if (seen.has(child.id)) return child.id;
      const childObj = objects.get(child.id);
      if (!childObj) return child.id;
      return walk(childObj);
    };
    const leftId = resolveChild(left);
    const rightId = resolveChild(right);
    const record = records.find((item) => item.id === id);
    if (record) {
      record.left = leftId;
      record.right = rightId;
    }
    return id;
  };
  const rootId = walk(root);
  if (rootId === null) throw new Error(`第 ${index} 步 ${variable} 的树根为空`);
  return {
    kind: 'tree',
    source: graphSource(options.runId, resolvedIndex, options.entry, bindingId, options.origin ?? 'trace'),
    variable,
    leftField,
    rightField,
    rootId: String(rootId),
    status: resolvedIndex === index ? 'current' : 'historical',
    requestedStep: index,
    snapshot: treeFromRecords(records),
  };
}

export function bindingScene(binding: GraphBinding | TreeBinding): Scene {
  return binding.kind === 'graph' ? graphScene(binding.snapshot) : treeScene(binding.snapshot);
}
