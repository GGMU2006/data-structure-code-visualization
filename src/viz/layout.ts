/** 场景布局工具：二叉树、图、文本宽度估算。 */

import type { SceneNode } from '@shared/scene';

export interface Point {
  x: number;
  y: number;
}

/** 粗略估算文本像素宽度：CJK 按 1em，ASCII 按 0.58em。 */
export function textWidth(text: string, fontPx = 12): number {
  let width = 0;
  for (const char of text) {
    width += /[\u3000-\u9fff\uff00-\uffef]/.test(char) ? fontPx : fontPx * 0.58;
  }
  return width;
}

export interface BinaryNodeInput<T> {
  key: string;
  data: T;
  left?: BinaryNodeInput<T>;
  right?: BinaryNodeInput<T>;
}

export interface LaidOutTree<T> {
  nodes: Array<{ key: string; data: T; x: number; y: number }>;
  width: number;
  height: number;
}

/** Reingold–Tilford 的简化版：按子树宽度分配水平空间。 */
export function layoutBinaryTree<T>(
  root: BinaryNodeInput<T>,
  options: { nodeW: number; nodeH: number; gapX: number; gapY: number; padX?: number; padY?: number } = {
    nodeW: 52,
    nodeH: 40,
    gapX: 28,
    gapY: 76,
  },
): LaidOutTree<T> {
  const { nodeW, nodeH, gapX, gapY, padX = 24, padY = 24 } = options;

  const widthOf = (node?: BinaryNodeInput<T>): number => {
    if (!node) return 0;
    const left = widthOf(node.left);
    const right = widthOf(node.right);
    if (!left && !right) return nodeW;
    if (!left || !right) return nodeW + Math.max(left, right) + gapX;
    return left + right + gapX * 2;
  };

  const out: Array<{ key: string; data: T; x: number; y: number }> = [];
  const place = (node: BinaryNodeInput<T> | undefined, left: number, depth: number): void => {
    if (!node) return;
    const total = widthOf(node);
    const leftW = widthOf(node.left);
    const rightW = widthOf(node.right);
    const childrenW = (leftW ? leftW : 0) + (rightW ? rightW : 0) + (leftW && rightW ? gapX : 0);
    const center = left + total / 2;
    out.push({ key: node.key, data: node.data, x: center - nodeW / 2, y: padY + depth * gapY });
    let cursor = left + (total - childrenW) / 2;
    if (node.left) {
      place(node.left, cursor, depth + 1);
      cursor += leftW + gapX;
    }
    if (node.right) place(node.right, cursor, depth + 1);
  };

  place(root, 0, 0);
  const maxDepth = out.reduce((max, item) => Math.max(max, (item.y - padY) / gapY), 0);
  return {
    nodes: out,
    width: Math.max(widthOf(root) + padX * 2, nodeW + padX * 2),
    height: padY * 2 + maxDepth * gapY + nodeH,
  };
}

/** 圆形布局：把 n 个节点均匀摆在圆周上。 */
export function circularLayout(
  count: number,
  center: Point,
  radius: number,
): Array<Point & { index: number }> {
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (index / Math.max(1, count)) * Math.PI * 2;
    return {
      index,
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    };
  });
}

export function nodeCenter(node: SceneNode): Point {
  return { x: node.x + node.w / 2, y: node.y + node.h / 2 };
}
