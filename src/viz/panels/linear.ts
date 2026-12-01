/** 栈 / 队列 / 哈希拉链面板。 */

import { emptyScene, type Scene, type SceneNode } from '@shared/scene';
import { detectField, findVar, formatValue, numericValue, structLabel } from '../data';
import type { PanelContext } from '../types';

export function buildStackQueuePanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable || variable.val.k !== 'ref') {
    return { ...emptyScene(320, 100), caption: `${label} · 尚未分配` };
  }
  const obj = objects.get(variable.val.id);
  const values = obj?.elems;
  if (!values || values.length === 0) return { ...emptyScene(320, 100), caption: `${label} · 空` };

  const vertical = (spec.options.orientation ?? 'horizontal') === 'vertical';
  const cellW = vertical ? 86 : 52;
  const cellH = vertical ? 30 : 38;
  const gap = 6;
  const pointerNames = [spec.options.top, spec.options.front, spec.options.rear].filter(Boolean) as string[];
  const pointers: Array<{ name: string; index: number }> = [];
  for (const name of pointerNames) {
    const pointer = numericValue(findVar(step, name)?.val);
    if (pointer !== undefined) pointers.push({ name, index: pointer });
  }

  const count = values.length;
  const width = vertical
    ? 150 + (pointerNames.length ? 90 : 0)
    : Math.max(260, count * (cellW + gap) + 40);
  const height = vertical ? count * (cellH + gap) + 60 : 120;
  const scene: Scene = { width, height, nodes: [], edges: [], caption: `${label} · ${count} 个元素` };

  values.forEach((value, index) => {
    const focused = ctx.focus.cells.get(spec.id)?.has(index) ?? false;
    const changed = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(index)) ?? false;
    const read = ctx.changes.readCells.get(obj.id)?.has(String(index)) ?? false;
    const x = vertical ? 70 : 18 + index * (cellW + gap);
    const y = vertical ? 20 + (count - 1 - index) * (cellH + gap) : 44;
    scene.nodes.push({
      id: `${spec.id}-cell-${index}`,
      shape: 'cell',
      x,
      y,
      w: cellW,
      h: cellH,
      label: formatValue(value),
      sub: vertical ? undefined : String(index),
      state: focused ? 'focus' : changed ? 'changed' : read ? 'active' : undefined,
      tone: 'default',
    });
  });

  pointers.forEach((pointer, pointerIndex) => {
    const targetIndex = pointer.index;
    const target = scene.nodes.find((node) => node.id === `${spec.id}-cell-${targetIndex}`);
    if (vertical) {
      const chip: SceneNode = {
        id: `${spec.id}-ptr-${pointer.name}`,
        shape: 'chip',
        x: width - 84,
        y: 20 + (count - 1 - targetIndex) * (cellH + gap) + 2,
        w: 70,
        h: 24,
        label: pointer.name,
        tone: 'accent',
        state: 'active',
      };
      scene.nodes.push(chip);
      if (target) {
        scene.edges.push({
          id: `sq-${pointer.name}-${pointerIndex}`,
          shape: 'pointer',
          from: chip.id,
          to: target.id,
          state: 'active',
        });
      }
      return;
    }
    const chip: SceneNode = {
      id: `${spec.id}-ptr-${pointer.name}`,
      shape: 'chip',
      x: 18 + targetIndex * (cellW + gap) + pointerIndex * 46,
      y: 10,
      w: 44,
      h: 22,
      label: pointer.name,
      tone: 'accent',
      state: 'active',
    };
    scene.nodes.push(chip);
    if (target) {
      scene.edges.push({
        id: `sq-${pointer.name}-${pointerIndex}`,
        shape: 'pointer',
        from: chip.id,
        to: target.id,
        state: 'active',
      });
    }
  });

  return scene;
}

export function buildHashChainingPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable || variable.val.k !== 'ref') return { ...emptyScene(340, 120), caption: `${label} · 尚未分配` };
  const obj = objects.get(variable.val.id);
  const buckets = obj?.elems;
  if (!buckets || buckets.length === 0) return { ...emptyScene(340, 120), caption: `${label} · 空表` };

  const chains: Array<Array<{ id: number; label: string }>> = [];
  buckets.forEach((bucket) => {
    const chain: Array<{ id: number; label: string }> = [];
    let current = bucket.k === 'ref' ? objects.get(bucket.id) : undefined;
    let guard = 0;
    while (current && guard < 12) {
      chain.push({ id: current.id, label: structLabel(current) });
      const nextField = detectField(current, ['next', 'link', 'succ'], 'next');
      const next = current.fields?.[nextField];
      current = next && next.k === 'ref' ? objects.get(next.id) : undefined;
      guard += 1;
    }
    chains.push(chain);
  });

  const maxChain = Math.max(0, ...chains.map((chain) => chain.length));
  const bucketW = 46;
  const nodeW = 58;
  const gap = 34;
  const rowH = 34;
  const width = Math.max(320, 60 + bucketW + 20 + maxChain * (nodeW + gap));
  const height = 40 + chains.length * rowH;
  const scene: Scene = { width, height, nodes: [], edges: [], caption: `${label} · ${chains.length} 个桶` };

  chains.forEach((chain, bucketIndex) => {
    const y = 20 + bucketIndex * rowH;
    scene.nodes.push({
      id: `${spec.id}-bucket-${bucketIndex}`,
      shape: 'cell',
      x: 16,
      y,
      w: bucketW,
      h: 26,
      label: String(bucketIndex),
      state: (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(bucketIndex))
        ? 'changed'
        : ctx.changes.readCells.get(obj.id)?.has(String(bucketIndex))
          ? 'active'
          : undefined,
      tone: 'slate',
    });
    chain.forEach((item, chainIndex) => {
      const nodeId = `${spec.id}-${bucketIndex}-${chainIndex}-${item.id}`;
      scene.nodes.push({
        id: nodeId,
        shape: 'node',
        x: 16 + bucketW + 20 + chainIndex * (nodeW + gap),
        y,
        w: nodeW,
        h: 26,
        label: item.label,
        tone: 'default',
      });
      const from = chainIndex === 0 ? `${spec.id}-bucket-${bucketIndex}` : `${spec.id}-${bucketIndex}-${chainIndex - 1}-${chain[chainIndex - 1].id}`;
      scene.edges.push({
        id: `hash-edge-${bucketIndex}-${chainIndex}`,
        shape: 'pointer',
        from,
        to: nodeId,
      });
    });
  });

  return scene;
}
