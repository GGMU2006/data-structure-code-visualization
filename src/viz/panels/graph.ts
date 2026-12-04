/** 图面板：邻接矩阵构图与边表构图。 */

import { emptyScene, type Scene, type SceneNode } from '@shared/scene';
import { graphFromEdgeList, graphFromMatrix } from '@shared/semantic';
import { graphScene as semanticGraphScene } from '@shared/semanticScene';
import { circularLayout } from '../layout';
import { findVar, numericValue, primitiveText, deref } from '../data';
import type { PanelContext } from '../types';

const NODE_W = 38;
const NODE_H = 38;

function optionNumber(ctx: PanelContext, value: string | undefined): number | undefined {
  if (!value) return undefined;
  const literal = Number(value);
  if (Number.isFinite(literal)) return literal;
  const variable = findVar(ctx.step, value);
  if (variable && variable.val.k === 'prim') {
    const parsed = Number(variable.val.v);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function graphScene(
  caption: string,
  nodeCount: number,
  edges: Array<{ from: number; to: number; label?: string; state?: SceneNode['state'] }>,
  focusedNodes: Set<number>,
): Scene {
  if (nodeCount === 0) return { ...emptyScene(340, 130), caption };
  const radius = Math.max(96, Math.min(190, nodeCount * 22));
  const cx = radius + 96;
  const cy = radius + 72;
  const positions = circularLayout(nodeCount, { x: cx, y: cy }, radius);
  const width = cx * 2;
  const height = cy * 2 + 40;
  const scene: Scene = { width, height, nodes: [], edges: [], caption };

  positions.forEach((position) => {
    const node: SceneNode = {
      id: `g-node-${position.index}`,
      shape: 'node',
      x: position.x - NODE_W / 2,
      y: position.y - NODE_H / 2,
      w: NODE_W,
      h: NODE_H,
      label: String(position.index),
      sub: undefined,
      state: focusedNodes.has(position.index) ? 'focus' : undefined,
      tone: focusedNodes.has(position.index) ? 'accent' : 'default',
    };
    scene.nodes.push(node);
  });

  edges.forEach((edge, index) => {
    if (edge.from === edge.to) return;
    scene.edges.push({
      id: `g-edge-${edge.from}-${edge.to}-${index}`,
      shape: 'edge',
      from: `g-node-${edge.from}`,
      to: `g-node-${edge.to}`,
      label: edge.label,
      state: edge.state,
    });
  });

  return scene;
}

export function buildGraphMatrixPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable || variable.val.k !== 'ref') return { ...emptyScene(340, 130), caption: `${label} · 尚未分配` };
  const obj = objects.get(variable.val.id);
  const rows = obj?.rows;
  if (!rows || rows.length === 0) return { ...emptyScene(340, 130), caption: `${label} · 尚未分配` };

  const declared = optionNumber(ctx, spec.options.n);
  const n = declared !== undefined && declared > 0 ? Math.min(rows.length, declared) : rows.length;
  const directed = spec.options.directed === '1';
  const weighted = spec.options.weighted !== '0';
  const matrix: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    const row: number[] = [];
    for (let j = 0; j < n; j += 1) row.push(numericValue(rows[i]?.[j]) ?? 0);
    matrix.push(row);
  }
  const snapshot = graphFromMatrix(matrix, n, { directed, noEdge: 0, selfLoops: spec.options.loops === '1' });
  const scene = semanticGraphScene(snapshot);
  if (!weighted) for (const edge of scene.edges) delete edge.label;

  const visitedVariable = spec.options.visited ? findVar(step, spec.options.visited) : undefined;
  const focused = new Set<number>();
  if (visitedVariable && visitedVariable.val.k === 'ref') {
    const visitedObj = objects.get(visitedVariable.val.id);
    visitedObj?.elems?.forEach((value, index) => {
      if (numericValue(value)) focused.add(index);
    });
  }
  for (const node of scene.nodes) {
    const id = Number(node.id.replace('graph-node-', ''));
    if (focused.has(id)) {
      node.state = 'focus';
      node.tone = 'accent';
    }
  }
  return { ...scene, caption: `${label} · ${n} 个顶点 · ${snapshot.edges.length} 条边` };
}

export function buildGraphEdgesPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable || variable.val.k !== 'ref') return { ...emptyScene(340, 130), caption: `${label} · 尚未分配` };
  const obj = objects.get(variable.val.id);
  const elems = obj?.elems;
  if (!elems || elems.length === 0) return { ...emptyScene(340, 130), caption: `${label} · 空边表` };

  const stateVar = spec.options.state ? findVar(step, spec.options.state) : undefined;
  const stateObj = stateVar && stateVar.val.k === 'ref' ? objects.get(stateVar.val.id) : undefined;

  const records: Array<{ from: number; to: number; weight?: number }> = [];
  const selectedFlags: boolean[] = [];
  elems.forEach((value, index) => {
    if (value.k !== 'ref') return;
    const edge = objects.get(value.id);
    if (!edge?.fields) return;
    const fieldNames = Object.keys(edge.fields);
    const fromField = spec.options.u ?? fieldNames.find((name) => edge.fields?.[name]?.k === 'prim') ?? 'u';
    const toField = spec.options.v ?? fieldNames.filter((name) => edge.fields?.[name]?.k === 'prim' && name !== fromField)[0] ?? 'v';
    const weightField = spec.options.w ?? fieldNames.filter((name) => edge.fields?.[name]?.k === 'prim' && name !== fromField && name !== toField)[0];
    const from = numericValue(edge.fields[fromField]);
    const to = numericValue(edge.fields[toField]);
    if (from === undefined || to === undefined) return;
    const weightText = weightField ? primitiveText(edge.fields[weightField]) : undefined;
    const weight = weightText === undefined ? undefined : Number(weightText);
    records.push({ from, to, weight: Number.isFinite(weight) ? weight : undefined });
    const selected = stateObj?.elems ? numericValue(stateObj.elems[index]) === 1 : false;
    selectedFlags.push(selected);
  });

  if (records.length === 0) return { ...emptyScene(340, 130), caption: `${label} · 空边表` };
  const declared = optionNumber(ctx, spec.options.n);
  const inferred = Math.max(...records.flatMap((edge) => [edge.from, edge.to])) + 1;
  const n = declared !== undefined && declared > 0 ? declared : inferred;
  const directed = spec.options.directed === '1';
  const snapshot = graphFromEdgeList(records, n, { directed, selfLoops: spec.options.loops === '1' });
  const scene = semanticGraphScene(snapshot);
  selectedFlags.forEach((selected, index) => {
    if (selected && scene.edges[index]) scene.edges[index].state = 'selected';
  });
  return { ...scene, caption: `${label} · ${n} 个顶点 · ${records.length} 条边` };
}

/** 未使用的占位，避免 tree-shake 误删 deref 导入时的类型告警。 */
export const __graphInternals = { deref };
