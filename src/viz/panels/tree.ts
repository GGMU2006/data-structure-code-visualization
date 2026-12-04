/** 二叉链表树面板：递归遍历 left/right（或 lchild/rchild）字段。 */

import { emptyScene, type Scene, type SceneNode } from '@shared/scene';
import type { Obj } from '@shared/trace';
import { deref, detectChildFields, findVar, structLabel } from '../data';
import { layoutBinaryTree, type BinaryNodeInput } from '../layout';
import type { PanelContext } from '../types';

interface TreePayload {
  objId: number;
  label: string;
  type: string;
}

const MAX_NODES = 64;

export function buildTreePanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable) return { ...emptyScene(340, 110), caption: `${label} · 尚未声明` };
  if (variable.val.k !== 'ref') {
    return {
      ...emptyScene(340, 110),
      caption: label,
      nodes: [
        {
          id: `${spec.id}-null`,
          shape: 'chip',
          x: 20,
          y: 40,
          w: 180,
          h: 28,
          label: `${spec.id} = ${variable.val.v}`,
          tone: 'slate',
        },
      ],
    };
  }

  const rootObj = objects.get(variable.val.id);
  if (!rootObj) return { ...emptyScene(340, 110), caption: `${label} · 空树` };
  const fields = detectChildFields(rootObj);
  const seen = new Set<number>();
  let count = 0;

  const build = (obj: Obj | undefined): BinaryNodeInput<TreePayload> | undefined => {
    if (!obj || seen.has(obj.id) || count >= MAX_NODES) return undefined;
    seen.add(obj.id);
    count += 1;
    const left = deref(objects, obj.fields?.[fields.left]);
    const right = deref(objects, obj.fields?.[fields.right]);
    return {
      key: String(obj.id),
      data: { objId: obj.id, label: structLabel(obj), type: obj.type },
      left: build(left),
      right: build(right),
    };
  };

  const tree = build(rootObj);
  if (!tree) return { ...emptyScene(340, 110), caption: `${label} · 空树` };

  const laid = layoutBinaryTree(tree, { nodeW: 58, nodeH: 42, gapX: 26, gapY: 76 });
  const truncated = [...seen].some((id) => objects.get(id)?.tag === 'truncated');
  const scene: Scene = {
    width: Math.max(320, laid.width),
    height: Math.max(180, laid.height),
    nodes: [],
    edges: [],
    caption: `${label} · ${count} 个结点${truncated ? ' · 已截断' : ''}`,
  };

  laid.nodes.forEach((item) => {
    const node: SceneNode = {
      id: `tree-node-${item.data.objId}`,
      shape: 'node',
      x: item.x,
      y: item.y,
      w: 58,
      h: 42,
      label: item.data.label,
      sub: 'node',
      state: ctx.changes.changedObjects.has(item.data.objId)
        ? 'changed'
        : item.data.objId === rootObj.id
          ? 'active'
          : undefined,
      tone: item.data.objId === rootObj.id ? 'accent' : 'default',
    };
    scene.nodes.push(node);
  });

  const edgesOf = (node: BinaryNodeInput<TreePayload>): void => {
    if (node.left) {
      scene.edges.push({
        id: `tree-edge-${node.key}-${node.left.key}`,
        shape: 'edge',
        from: `tree-node-${node.data.objId}`,
        to: `tree-node-${node.left.data.objId}`,
        label: 'L',
      });
      edgesOf(node.left);
    }
    if (node.right) {
      scene.edges.push({
        id: `tree-edge-${node.key}-${node.right.key}`,
        shape: 'edge',
        from: `tree-node-${node.data.objId}`,
        to: `tree-node-${node.right.data.objId}`,
        label: 'R',
      });
      edgesOf(node.right);
    }
  };
  edgesOf(tree);

  return scene;
}
