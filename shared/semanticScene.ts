import type { Scene, SceneEdge, SceneNode } from './scene';
import type { GraphSnapshot, TreeSnapshot } from './semantic';

/** G0 共用图布局：简单圆环；拓扑不变时按 id 顺序稳定。 */
export function graphScene(snapshot: GraphSnapshot, width = 520, height = 320): Scene {
  const nodes: SceneNode[] = [];
  const positions = new Map<string, SceneNode>();
  const count = Math.max(1, snapshot.nodes.length);
  const radius = Math.min(width, height) * 0.32;
  const cx = width / 2;
  const cy = height / 2;
  snapshot.nodes.forEach((node, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
    const item: SceneNode = {
      id: `graph-node-${node.id}`,
      shape: 'node',
      x: cx + Math.cos(angle) * radius - 22,
      y: cy + Math.sin(angle) * radius - 14,
      w: 44,
      h: 28,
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
    width,
    height,
    nodes: edges.length === 0
      ? [...nodes, { id: 'graph-empty', shape: 'label', x: 20, y: 20, w: 160, h: 20, label: '无边', tone: 'slate' }]
      : nodes,
    edges,
    caption: snapshot.complete ? `${snapshot.nodes.length} 点 · ${snapshot.edges.length} 边` : '部分图',
  };
}

/** G0 共用树布局：保留根、深度和左右槽位；森林并列。 */
export function treeScene(snapshot: TreeSnapshot, width = 520, height = 300): Scene {
  const byId = new Map(snapshot.nodes.map((node) => [node.id, node]));
  const depth = new Map<string, number>();
  const order: string[] = [];
  const visiting = new Set<string>();
  function walk(id: string, level: number): void {
    if (visiting.has(id) || !byId.has(id)) return;
    visiting.add(id);
    depth.set(id, level);
    const node = byId.get(id)!;
    order.push(id);
    if (node.left) walk(node.left, level + 1);
    if (node.right) walk(node.right, level + 1);
    for (const child of node.children ?? []) walk(child, level + 1);
    visiting.delete(id);
  }
  for (const root of snapshot.roots) walk(root, 0);
  const maxDepth = Math.max(0, ...depth.values());
  const levelCounts = new Map<number, number>();
  const nodes: SceneNode[] = [];
  const positions = new Map<string, SceneNode>();
  for (const id of order) {
    const node = byId.get(id)!;
    const level = depth.get(id) ?? 0;
    const index = levelCounts.get(level) ?? 0;
    levelCounts.set(level, index + 1);
    const countAtLevel = snapshot.nodes.filter((item) => depth.get(item.id) === level).length || 1;
    const gap = width / (countAtLevel + 1);
    const item: SceneNode = {
      id: `tree-node-${id}`,
      shape: 'node',
      x: gap * (index + 1) - 22,
      y: 32 + (height - 64) * (maxDepth === 0 ? 0 : level / maxDepth) - 14,
      w: 44,
      h: 28,
      label: node.label,
      sub: node.id,
    };
    nodes.push(item);
    positions.set(id, item);
  }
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
    width,
    height,
    nodes,
    edges,
    caption: snapshot.complete ? `${snapshot.nodes.length} 节点` : '部分树',
  };
}
