/** 并查集森林面板：按父数组绘制森林。 */

import { emptyScene, type Scene } from '@shared/scene';
import { findVar, formatValue, numericValue } from '../data';
import type { PanelContext } from '../types';

interface ForestNode {
  index: number;
  children: number[];
}

const NODE_W = 44;
const NODE_H = 36;
const GAP_X = 22;
const GAP_Y = 62;

export function buildForestPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable || variable.val.k !== 'ref') return { ...emptyScene(340, 120), caption: `${label} · 尚未分配` };
  const obj = objects.get(variable.val.id);
  const values = obj?.elems;
  if (!values || values.length === 0) return { ...emptyScene(340, 120), caption: `${label} · 空集合` };

  const parents = values.map((value) => numericValue(value) ?? -1);
  const nodes: ForestNode[] = parents.map((parent, index) => ({
    index,
    children: parents.map((_, childIndex) => (parents[childIndex] === index && childIndex !== index ? childIndex : -1)).filter((value) => value >= 0),
  }));
  const roots = parents
    .map((parent, index) => (parent < 0 || parent === index ? index : -1))
    .filter((index) => index >= 0);
  const effectiveRoots = roots.length > 0 ? roots : [0];

  const widthOf = (index: number, guard = 0): number => {
    if (guard > 32) return NODE_W;
    const children = nodes[index].children;
    if (children.length === 0) return NODE_W;
    const sum = children.reduce((total, child) => total + widthOf(child, guard + 1), 0) + GAP_X * (children.length - 1);
    return Math.max(NODE_W, sum);
  };

  const positions = new Map<number, { x: number; y: number }>();
  const place = (index: number, left: number, depth: number, guard = 0): void => {
    if (guard > 32 || positions.has(index)) return;
    const width = widthOf(index, guard);
    positions.set(index, { x: left + width / 2 - NODE_W / 2, y: 22 + depth * GAP_Y });
    let cursor = left;
    for (const child of nodes[index].children) {
      const childWidth = widthOf(child, guard + 1);
      place(child, cursor, depth + 1, guard + 1);
      cursor += childWidth + GAP_X;
    }
  };

  let cursor = 20;
  for (const root of effectiveRoots) {
    if (positions.has(root)) continue;
    place(root, cursor, 0);
    cursor += widthOf(root) + GAP_X * 2;
  }

  const maxX = Math.max(...[...positions.values()].map((position) => position.x + NODE_W), 220);
  const maxY = Math.max(...[...positions.values()].map((position) => position.y + NODE_H), 120);
  const scene: Scene = {
    width: Math.max(320, maxX + 20),
    height: Math.max(140, maxY + 30),
    nodes: [],
    edges: [],
    caption: `${label} · ${effectiveRoots.length} 棵树`,
  };

  positions.forEach((position, index) => {
    const parent = parents[index];
    const focused = ctx.focus.vars.has(String(index)) || ctx.focus.cells.get(spec.id)?.has(index);
    const changed = ctx.changes.changedObjects.has(obj.id) && Boolean((ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(index)));
    scene.nodes.push({
      id: `${spec.id}-f-${index}`,
      shape: 'node',
      x: position.x,
      y: position.y,
      w: NODE_W,
      h: NODE_H,
      label: String(index),
      sub: parent === index || parent < 0 ? 'root' : `p=${parent}`,
      state: focused ? 'focus' : changed ? 'changed' : undefined,
      tone: parent === index || parent < 0 ? 'accent' : 'default',
    });
  });

  positions.forEach((_, index) => {
    const parent = parents[index];
    if (parent < 0 || parent === index || !positions.has(parent)) return;
    scene.edges.push({
      id: `${spec.id}-fe-${parent}-${index}`,
      shape: 'edge',
      from: `${spec.id}-f-${parent}`,
      to: `${spec.id}-f-${index}`,
    });
  });

  return scene;
}

/** 内容测试用：父数组的显示值。 */
export function parentText(values: Array<number | undefined>): string {
  return values.map((value) => formatValue(value === undefined ? undefined : { k: 'prim', t: 'int', v: String(value) })).join(' ');
}
