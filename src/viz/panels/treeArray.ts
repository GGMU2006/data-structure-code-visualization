/** 数组式二叉树：堆、哈夫曼树、完全二叉树下标布局。 */

import { emptyScene, type Scene, type SceneNode } from '@shared/scene';
import type { Val } from '@shared/trace';
import { findVar, formatValue } from '../data';
import { layoutBinaryTree, type BinaryNodeInput } from '../layout';
import type { PanelContext } from '../types';

export function buildTreeArrayPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  const notReady = { ...emptyScene(340, 110), caption: `${label} · 尚未分配` };
  if (!variable) return { ...notReady, caption: `${label} · 尚未声明` };
  if (variable.val.k !== 'ref') return notReady;
  const obj = objects.get(variable.val.id);
  const values = obj?.elems;
  if (!values || values.length === 0) return notReady;

  const zeroBased = spec.options.zero === '1';
  const empty = spec.options.empty ?? '-1';
  const childrenOf = (index: number): [number, number] => {
    if (zeroBased) return [index * 2 + 1, index * 2 + 2];
    const left = index === 0 ? 1 : index * 2;
    return [left, left + 1];
  };

  const isPresent = (index: number): boolean => {
    const value = values[index];
    if (!value) return false;
    return !(value.k === 'prim' && value.v === empty);
  };

  const build = (index: number, seen: Set<number>): BinaryNodeInput<Val> | undefined => {
    if (!isPresent(index) || seen.has(index) || seen.size > 64) return undefined;
    seen.add(index);
    const [left, right] = childrenOf(index);
    const node: BinaryNodeInput<Val> = {
      key: String(index),
      data: values[index],
      left: undefined,
      right: undefined,
    };
    if (isPresent(left)) node.left = build(left, seen);
    if (isPresent(right)) node.right = build(right, seen);
    return node;
  };

  const start = isPresent(0) ? 0 : 1;
  const root = build(start, new Set<number>());
  if (!root) return { ...emptyScene(340, 110), caption: `${label} · 空` };

  const laid = layoutBinaryTree(root, { nodeW: 52, nodeH: 42, gapX: 22, gapY: 72 });
  const scene: Scene = {
    width: Math.max(320, laid.width),
    height: Math.max(180, laid.height),
    nodes: [],
    edges: [],
    caption: `${label} · 数组式树`,
  };

  laid.nodes.forEach((item) => {
    const index = Number(item.key);
    const focused = ctx.focus.cells.get(spec.id)?.has(index) ?? false;
    const changed = (ctx.changes.cells.get(obj?.id ?? -1) ?? ctx.changes.writeCells.get(obj?.id ?? -1))?.has(String(index)) ?? false;
    const node: SceneNode = {
      id: `${spec.id}-t-${item.key}`,
      shape: 'node',
      x: item.x,
      y: item.y,
      w: 52,
      h: 42,
      label: formatValue(item.data),
      sub: `[${item.key}]`,
      state: focused ? 'focus' : changed ? 'changed' : undefined,
      tone: focused ? 'accent' : 'default',
    };
    scene.nodes.push(node);
  });

  const edgesOf = (node: BinaryNodeInput<Val>): void => {
    if (node.left) {
      scene.edges.push({
        id: `ta-${node.key}-l`,
        shape: 'edge',
        from: `${spec.id}-t-${node.key}`,
        to: `${spec.id}-t-${node.left.key}`,
      });
      edgesOf(node.left);
    }
    if (node.right) {
      scene.edges.push({
        id: `ta-${node.key}-r`,
        shape: 'edge',
        from: `${spec.id}-t-${node.key}`,
        to: `${spec.id}-t-${node.right.key}`,
      });
      edgesOf(node.right);
    }
  };
  edgesOf(root);

  return scene;
}
