import { describe, expect, it } from 'vitest';
import { graphFromAdjList, treeFromRecords } from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';

describe('S1 大图/深树观察范围', () => {
  it('50 点图的节点总量与 caption 一致', () => {
    const graph = graphFromAdjList(
      Array.from({ length: 50 }, (_, index) => [[(index + 1) % 50, 1] as [number, number]]),
      50,
      { directed: true },
    );
    const scene = graphScene(graph);
    expect(scene.nodes).toHaveLength(50);
    expect(scene.caption).toContain('50 点');
  });

  it('31 节点深树保留全部节点与层次坐标', () => {
    const records = Array.from({ length: 31 }, (_, index) => ({
      id: index,
      value: index,
      left: index * 2 + 1 < 31 ? index * 2 + 1 : null,
      right: index * 2 + 2 < 31 ? index * 2 + 2 : null,
    }));
    const scene = treeScene(treeFromRecords(records));
    expect(scene.nodes).toHaveLength(31);
    expect(scene.caption).toContain('31 节点');
    const ys = new Set(scene.nodes.map((node) => node.y));
    expect(ys.size).toBeGreaterThan(4);
  });
});
