/** 单链表 / 双链表 / 循环链表面板。 */

import { emptyScene, type Scene, type SceneNode } from '@shared/scene';
import { detectField, structLabel, walkLinks } from '../data';
import type { PanelContext } from '../types';

const PAD = 22;
const NODE_W = 74;
const NODE_H = 46;
const GAP = 54;

export function buildListPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = step.frames
    .slice()
    .reverse()
    .flatMap((frame) => frame.vars)
    .find((item) => item.name === spec.id);

  if (!variable) return { ...emptyScene(320, 100), caption: `${label} · 尚未声明` };

  const sample = variable.val.k === 'ref' ? objects.get(variable.val.id) : undefined;
  if (!sample && variable.val.k === 'prim') {
    return {
      ...emptyScene(320, 100),
      caption: label,
      nodes: [
        {
          id: `${spec.id}-null`,
          shape: 'chip',
          x: PAD,
          y: 30,
          w: 170,
          h: 30,
          label: `${spec.id} = ${variable.val.v}`,
          tone: 'slate',
        },
      ],
    };
  }

  const nextField = spec.options.field ?? detectField(sample, ['next', 'link', 'succ'], 'next');
  const prevField = spec.options.prev ?? (sample?.fields && 'prev' in sample.fields ? 'prev' : undefined);
  const { ids, objs, cycleTo } = walkLinks(objects, variable.val, nextField);
  const truncated = objs.some((obj) => obj.tag === 'truncated');
  if (ids.length === 0) {
    return {
      ...emptyScene(320, 100),
      caption: `${label} · 空链表`,
      nodes: [
        {
          id: `${spec.id}-head`,
          shape: 'chip',
          x: PAD,
          y: 32,
          w: 180,
          h: 30,
          label: `${spec.id} = NULL`,
          tone: 'slate',
        },
      ],
    };
  }

  const chipW = Math.max(56, spec.id.length * 8 + 20);
  const width = PAD * 2 + chipW + 30 + ids.length * (NODE_W + GAP);
  const height = prevField ? 190 : 140;
  const scene: Scene = {
    width: Math.max(320, width),
    height,
    nodes: [],
    edges: [],
    caption: `${label} · ${ids.length} 个结点${cycleTo !== null ? ' · 检测到环' : ''}${truncated ? ' · 已截断' : ''}`,
  };

  scene.nodes.push({
    id: `${spec.id}-head`,
    shape: 'chip',
    x: PAD,
    y: 62,
    w: chipW,
    h: 28,
    label: spec.id,
    tone: 'accent',
    state: 'active',
  });

  const positions = new Map<number, { x: number; y: number }>();
  ids.forEach((id, index) => {
    const obj = objs[index];
    const x = PAD + chipW + 34 + index * (NODE_W + GAP);
    const y = 50;
    positions.set(id, { x, y });
    const node: SceneNode = {
      id: `list-node-${id}`,
      shape: 'node',
      x,
      y,
      w: NODE_W,
      h: NODE_H,
      label: structLabel(obj),
      sub: obj.type.replace(/^struct\s+/, '').slice(0, 12),
      state: ctx.changes.changedObjects.has(id) ? 'changed' : index === 0 ? 'active' : undefined,
      tone: index === 0 ? 'accent' : 'default',
    };
    scene.nodes.push(node);
  });

  scene.edges.push({
    id: `edge-head-${spec.id}`,
    shape: 'pointer',
    from: `${spec.id}-head`,
    to: `list-node-${ids[0]}`,
    label: nextField,
    state: 'active',
  });

  ids.forEach((id, index) => {
    const nextId = ids[index + 1];
    if (nextId !== undefined) {
      scene.edges.push({
        id: `edge-${id}-${nextId}`,
        shape: 'pointer',
        from: `list-node-${id}`,
        to: `list-node-${nextId}`,
        label: nextField,
      });
    }
  });

  if (cycleTo !== null) {
    const from = ids[ids.length - 1];
    scene.edges.push({
      id: `edge-cycle-${from}`,
      shape: 'dash',
      from: `list-node-${from}`,
      to: `list-node-${cycleTo}`,
      label: 'cycle',
      state: 'dead',
    });
  }

  const last = ids[ids.length - 1];
  scene.nodes.push({
    id: `${spec.id}-null`,
    shape: 'chip',
    x: PAD + chipW + 34 + ids.length * (NODE_W + GAP) - GAP + 16,
    y: 60,
    w: 52,
    h: 26,
    label: 'NULL',
    tone: 'slate',
  });
  scene.edges.push({
    id: `edge-${last}-null`,
    shape: 'pointer',
    from: `list-node-${last}`,
    to: `${spec.id}-null`,
    label: nextField,
    state: 'selected',
  });

  if (prevField) {
    ids.forEach((id, index) => {
      const prevId = index === 0 ? undefined : ids[index - 1];
      if (!prevId) return;
      scene.edges.push({
        id: `prev-${id}-${prevId}`,
        shape: 'thread',
        from: `list-node-${id}`,
        to: `list-node-${prevId}`,
        label: prevField,
      });
    });
  }

  return scene;
}
