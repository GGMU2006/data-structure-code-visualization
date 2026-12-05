import type { Scene, SceneEdge, SceneNode } from './scene';
import type { GraphSnapshot, TreeSnapshot } from './semantic';

/** 节点矩形尺寸（与 SceneSvg 的绘制尺寸一致）。 */
const NODE_W = 44;
const NODE_H = 28;

/** 相邻节点矩形之间必须保留的最小水平/弧长间距。 */
const MIN_GAP_X = 22;
const GRAPH_MIN_PITCH = 54;

const TREE_LEVEL_H = 88;
const TREE_PAD_X = 24;
const TREE_PAD_Y = 32;
/** 单侧孩子相对父节点的水平偏移：保证「只有右孩子」不会被画成左孩子。 */
const SIDE_STEP = 18;

function fitCaption(parts: Array<string | undefined>): string {
  return parts.filter((part): part is string => Boolean(part)).join(' · ');
}

/**
 * G0 共用图布局：圆环；半径按节点数扩张，保证相邻节点弧长不小于 MIN_PITCH，
 * 因此 50 点图也不会出现节点矩形重叠。拓扑不变时按 id 顺序稳定。
 */
export function graphScene(snapshot: GraphSnapshot, width = 520, height = 320): Scene {
  const nodes: SceneNode[] = [];
  const positions = new Map<string, SceneNode>();
  const count = Math.max(1, snapshot.nodes.length);
  const radiusByCount = (count * GRAPH_MIN_PITCH) / (Math.PI * 2);
  const radius = Math.max(Math.min(width, height) * 0.32, radiusByCount);
  const canvasWidth = Math.max(width, Math.ceil(2 * (radius + NODE_W / 2 + TREE_PAD_X)));
  const canvasHeight = Math.max(height, Math.ceil(2 * (radius + NODE_H / 2 + TREE_PAD_X)));
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  snapshot.nodes.forEach((node, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
    const item: SceneNode = {
      id: `graph-node-${node.id}`,
      shape: 'node',
      x: cx + Math.cos(angle) * radius - NODE_W / 2,
      y: cy + Math.sin(angle) * radius - NODE_H / 2,
      w: NODE_W,
      h: NODE_H,
      label: node.label,
      sub: node.id,
    };
    nodes.push(item);
    positions.set(node.id, item);
  });
  const edges: SceneEdge[] = [];
  for (const edge of snapshot.edges) {
    const from = positions.get(edge.source);
    const to = positions.get(edge.target);
    if (!from || !to) continue;
    edges.push({
      id: `graph-edge-${edge.id}`,
      shape: edge.directed ? 'arrow' : 'edge',
      from: from.id,
      to: to.id,
      label: edge.weight?.text,
    });
  }
  return {
    width: canvasWidth,
    height: canvasHeight,
    nodes: edges.length === 0
      ? [...nodes, { id: 'graph-empty', shape: 'label', x: 20, y: 20, w: 160, h: 20, label: '无边', tone: 'slate' }]
      : nodes,
    edges,
    caption: fitCaption([
      snapshot.complete ? `${snapshot.nodes.length} 点 · ${snapshot.edges.length} 边` : `部分图 · ${snapshot.nodes.length} 点 · ${snapshot.edges.length} 边`,
      `画布 ${canvasWidth}×${canvasHeight}`,
    ]),
  };
}

/** 树节点的孩子顺序：left、right、children（多叉）。 */
function childrenOf(node: { left?: string; right?: string; children?: string[] }): string[] {
  return [node.left, node.right, ...(node.children ?? [])].filter(
    (child): child is string => Boolean(child),
  );
}

/**
 * G0 共用树布局：按子树宽度分配水平槽位（左右槽位、根、层次都保留），
 * 相邻节点至少间隔 MIN_GAP_X，画布宽度随叶子数量增长，不再重叠。
 * 森林并列；环/共享子节点只画一次并保留原边，避免无限递归。
 */
export function treeScene(snapshot: TreeSnapshot, width = 520, height = 300): Scene {
  const byId = new Map(snapshot.nodes.map((node) => [node.id, node]));
  const nodes: SceneNode[] = [];
  const positions = new Map<string, SceneNode>();
  const subtreeWidth = new Map<string, number>();
  const measuring = new Set<string>();
  let maxDepth = 0;

  const visibleChildren = (id: string): string[] => {
    const node = byId.get(id);
    if (!node) return [];
    return childrenOf(node).filter((child) => byId.has(child));
  };

  const widthOf = (id: string): number => {
    const cached = subtreeWidth.get(id);
    if (cached !== undefined) return cached;
    if (measuring.has(id)) return NODE_W;
    measuring.add(id);
    const children = visibleChildren(id);
    let total = NODE_W;
    if (children.length > 0) {
      const childWidths = children.map((child) => widthOf(child));
      total = Math.max(
        NODE_W,
        childWidths.reduce((sum, childWidth) => sum + childWidth, 0) + MIN_GAP_X * (children.length - 1),
      );
    }
    measuring.delete(id);
    subtreeWidth.set(id, total);
    return total;
  };

  const place = (id: string, left: number, level: number): void => {
    if (positions.has(id)) return;
    const node = byId.get(id);
    if (!node) return;
    maxDepth = Math.max(maxDepth, level);
    const total = widthOf(id);
    const item: SceneNode = {
      id: `tree-node-${id}`,
      shape: 'node',
      x: left + total / 2 - NODE_W / 2,
      y: TREE_PAD_Y + level * TREE_LEVEL_H - NODE_H / 2,
      w: NODE_W,
      h: NODE_H,
      label: node.label,
      sub: node.id,
    };
    positions.set(id, item);
    nodes.push(item);
    const children = visibleChildren(id);
    if (children.length === 1) {
      // 单侧孩子保留左右位置（只右不左），偏移量小于 MIN_GAP_X，不会压到同级子树。
      const only = children[0];
      const offset = node.left === only ? -SIDE_STEP : node.right === only ? SIDE_STEP : 0;
      place(only, left + offset, level + 1);
      return;
    }
    let cursor = left;
    for (const child of children) {
      const childWidth = widthOf(child);
      place(child, cursor, level + 1);
      cursor += childWidth + MIN_GAP_X;
    }
  };

  const roots = snapshot.roots.filter((root) => byId.has(root));
  const rootGap = MIN_GAP_X * 2;
  let cursor = TREE_PAD_X;
  for (const root of roots) {
    place(root, cursor, 0);
    cursor += widthOf(root) + rootGap;
  }

  // 按真实节点包围盒收口：单侧孩子的偏移可能越出名义槽位，画布按实际范围扩张。
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  for (const item of nodes) {
    minX = Math.min(minX, item.x);
    maxX = Math.max(maxX, item.x + item.w);
  }
  const bboxWidth = nodes.length > 0 ? maxX - minX : 0;
  const canvasWidth = Math.max(width, Math.ceil(bboxWidth + TREE_PAD_X * 2));
  const canvasHeight = Math.max(height, Math.ceil(TREE_PAD_Y + maxDepth * TREE_LEVEL_H + NODE_H / 2 + TREE_PAD_Y));
  // 小树保持居中，宽树从左边距开始铺满可用画布。
  const shift = nodes.length > 0 ? (canvasWidth - bboxWidth) / 2 - minX : 0;
  for (const item of nodes) item.x += shift;

  const edges: SceneEdge[] = [];
  for (const node of byId.values()) {
    const from = positions.get(node.id);
    if (!from) continue;
    for (const [child, label] of [
      [node.left, 'L'],
      [node.right, 'R'],
      ...(node.children ?? []).map((item) => [item, ''] as const),
    ] as Array<[string | undefined, string]>) {
      const to = child ? positions.get(child) : undefined;
      if (!to) continue;
      edges.push({ id: `tree-edge-${node.id}-${child}`, shape: 'pointer', from: from.id, to: to.id, label });
    }
  }
  return {
    width: canvasWidth,
    height: canvasHeight,
    nodes,
    edges,
    caption: fitCaption([
      snapshot.complete ? `${snapshot.nodes.length} 节点` : `部分树 · ${snapshot.nodes.length} 节点`,
      `画布 ${canvasWidth}×${canvasHeight}`,
    ]),
  };
}
