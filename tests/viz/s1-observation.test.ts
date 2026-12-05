import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { graphFromAdjList, treeFromRecords } from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';
import type { Scene, SceneNode } from '@shared/scene';
import { SceneSvg } from '@/viz/SceneSvg';

/** 真实几何检查：矩形相交即视为标签互相遮挡。 */
function overlappingPairs(scene: Scene): Array<[SceneNode, SceneNode]> {
  const pairs: Array<[SceneNode, SceneNode]> = [];
  for (let i = 0; i < scene.nodes.length; i += 1) {
    for (let j = i + 1; j < scene.nodes.length; j += 1) {
      const a = scene.nodes[i]!;
      const b = scene.nodes[j]!;
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) pairs.push([a, b]);
    }
  }
  return pairs;
}

function outsideCanvas(scene: Scene): SceneNode[] {
  return scene.nodes.filter(
    (node) => node.x < 0 || node.y < 0 || node.x + node.w > scene.width + 0.5 || node.y + node.h > scene.height + 0.5,
  );
}

function completeTree(count: number) {
  return treeFromRecords(
    Array.from({ length: count }, (_, index) => ({
      id: index,
      value: index,
      left: index * 2 + 1 < count ? index * 2 + 1 : null,
      right: index * 2 + 2 < count ? index * 2 + 2 : null,
    })),
  );
}

describe('S1-05-05 大结构观察范围与可读性', () => {
  it('50 点图的节点总量与 caption 一致，且节点矩形不重叠', () => {
    const graph = graphFromAdjList(
      Array.from({ length: 50 }, (_, index) => [[(index + 1) % 50, 1] as [number, number]]),
      50,
      { directed: true },
    );
    const scene = graphScene(graph);
    expect(scene.nodes).toHaveLength(50);
    expect(scene.caption).toContain('50 点');
    expect(scene.caption).toContain('画布');
    expect(overlappingPairs(scene)).toHaveLength(0);
    expect(outsideCanvas(scene)).toHaveLength(0);
    // 环上相邻节点的中心距必须大于节点宽度，标签才有间距
    const pitches: number[] = [];
    for (let index = 0; index < scene.nodes.length; index += 1) {
      const current = scene.nodes[index]!;
      const next = scene.nodes[(index + 1) % scene.nodes.length]!;
      pitches.push(Math.hypot(current.x - next.x, current.y - next.y));
    }
    expect(Math.min(...pitches)).toBeGreaterThan(44);
    expect(scene.width).toBeGreaterThanOrEqual(900);
  });

  it('31 节点完全二叉树没有矩形重叠，画布按叶子数扩张', () => {
    const scene = treeScene(completeTree(31));
    expect(scene.nodes).toHaveLength(31);
    expect(scene.caption).toContain('31 节点');
    expect(scene.caption).toContain('画布');
    expect(overlappingPairs(scene)).toHaveLength(0);
    expect(outsideCanvas(scene)).toHaveLength(0);
    // 5 层：叶子在最后一层，16 片叶子等距铺开
    const ys = [...new Set(scene.nodes.map((node) => node.y))].sort((a, b) => a - b);
    expect(ys).toHaveLength(5);
    const leaves = scene.nodes.filter((node) => node.y === ys[ys.length - 1]).map((node) => node.x).sort((a, b) => a - b);
    expect(leaves).toHaveLength(16);
    const gaps = leaves.slice(1).map((x, index) => x - leaves[index]!);
    // 节点宽 44；至少留 16px 空隙，否则标签会挤在一起
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(60);
    expect(scene.width).toBeGreaterThan(520);
  });

  it('真正的单链深树不重叠、不出画布、高度随层数增长', () => {
    const depth = 60;
    const records = Array.from({ length: depth }, (_, index) => ({
      id: index,
      value: index,
      left: index + 1 < depth ? index + 1 : null,
      right: null,
    }));
    const scene = treeScene(treeFromRecords(records));
    expect(scene.nodes).toHaveLength(depth);
    expect(overlappingPairs(scene)).toHaveLength(0);
    expect(outsideCanvas(scene)).toHaveLength(0);
    expect(Math.min(...scene.nodes.map((node) => node.x))).toBeGreaterThanOrEqual(0);
    // 层数 = 60，层高 88；高度必须真实增长而不是压在 300
    expect(new Set(scene.nodes.map((node) => node.y)).size).toBe(depth);
    expect(scene.height).toBeGreaterThan(60 * 60);
    expect(scene.caption).toContain('60 节点');
    // 单链是左孩子：每层都比父节点更靠左
    const ordered = [...scene.nodes].sort((a, b) => a.y - b.y);
    for (let index = 1; index < ordered.length; index += 1) {
      expect(ordered[index]!.x).toBeLessThan(ordered[index - 1]!.x);
    }
  });

  it('大场景按 1:1 尺寸输出，小场景保持自适应', () => {
    const wide = treeScene(completeTree(31));
    const wideHtml = renderToStaticMarkup(createElement(SceneSvg, { scene: wide }));
    expect(wideHtml).toContain('scene--fixed');
    expect(wideHtml).toContain(`width:${wide.width}px`);
    expect(wideHtml).toContain('max-height:none');
    expect(wideHtml).toContain(`data-scene-width="${wide.width}"`);

    const small = treeScene(treeFromRecords([{ id: 0, value: 7, left: null, right: null }]));
    const smallHtml = renderToStaticMarkup(createElement(SceneSvg, { scene: small }));
    expect(smallHtml).not.toContain('scene--fixed');
    expect(smallHtml).not.toContain('max-height:none');
  });

  it('缩放比例参与大场景尺寸，用于滚动/缩放观察', () => {
    const wide = treeScene(completeTree(31));
    const half = renderToStaticMarkup(createElement(SceneSvg, { scene: wide, scale: 0.5 }));
    expect(half).toContain(`width:${Math.round(wide.width * 0.5)}px`);
    expect(half).toContain('data-scene-scale="0.5"');
  });
});
