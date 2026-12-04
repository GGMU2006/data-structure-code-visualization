import { describe, expect, it } from 'vitest';
import { graphFromAdjList, graphFromEdgeList, graphFromMatrix, treeFromArrays, treeFromRecords } from '@shared/semantic';

describe('G0 图三表示归一', () => {
  const INF = Number.MAX_SAFE_INTEGER;
  const matrix = [
    [0, 2, 5, 0],
    [0, 0, 3, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const adjacency: Array<Array<[number, number]>> = [[[1, 2], [2, 5]], [[2, 3]], [], []];
  const edges = [
    { from: 0, to: 1, weight: 2 },
    { from: 0, to: 2, weight: 5 },
    { from: 1, to: 2, weight: 3 },
  ];

  it('矩阵、邻接表、边表得到同一有向图与孤立点', () => {
    const fromMatrix = graphFromMatrix(matrix, 4, { directed: true, noEdge: 0 });
    const fromList = graphFromAdjList(adjacency, 4, { directed: true });
    const fromEdges = graphFromEdgeList(edges, 4, { directed: true });
    for (const graph of [fromList, fromEdges]) {
      expect(graph.nodes).toEqual(fromMatrix.nodes);
      expect(graph.edges.map((edge) => [edge.source, edge.target, edge.weight?.text])).toEqual(
        fromMatrix.edges.map((edge) => [edge.source, edge.target, edge.weight?.text]),
      );
    }
    expect(fromMatrix.nodes.find((node) => node.id === '3')?.label).toBe('3');
    expect(fromMatrix.edges.every((edge) => edge.directed)).toBe(true);
  });

  it('无向双向存储合并为一条边，0 权可按策略保留', () => {
    const undirected = [
      [-1, 0, 4],
      [-1, -1, -1],
      [4, -1, -1],
    ];
    const graph = graphFromMatrix(undirected, 3, { directed: false, zeroIsEdge: true, noEdge: -1 });
    expect(graph.edges).toHaveLength(2);
    expect(graph.edges[0]).toMatchObject({ source: '0', target: '1', weight: { text: '0' } });
    expect(graph.diagnostics).toEqual([]);
  });

  it('无效边只产生诊断，不进入图', () => {
    const graph = graphFromAdjList([[[9, 1]]], 2, { directed: true });
    expect(graph.edges).toHaveLength(0);
    expect(graph.diagnostics[0]).toContain('越界');
  });
});

describe('G0 树两种表示归一', () => {
  const records = [
    { id: 0, value: 1, left: 1, right: 2 },
    { id: 1, value: 2, left: 3, right: null },
    { id: 2, value: 3, left: null, right: null },
    { id: 3, value: 4, left: null, right: null },
  ];
  const values = [1, 2, 3, 4];
  const left = [1, 3, -1, -1];
  const right = [2, -1, -1, -1];

  it('指针记录与节点池数组得到同一根、左右位置和重复值', () => {
    const pointer = treeFromRecords(records);
    const pool = treeFromArrays(values, left, right, 4, 0);
    expect(pointer.roots).toEqual(['0']);
    expect(pool.roots).toEqual(['0']);
    expect(pointer.nodes.map((node) => [node.id, node.label, node.left, node.right])).toEqual(
      pool.nodes.map((node) => [node.id, node.label, node.left, node.right]),
    );
    expect(pointer.nodes.find((node) => node.id === '2')?.left).toBeUndefined();
    expect(pointer.nodes.find((node) => node.id === '2')?.right).toBeUndefined();
  });

  it('合法 0/负值不被当成空孩子；空树与单根可表达', () => {
    const tree = treeFromRecords([
      { id: 0, value: 0, left: 1, right: null },
      { id: 1, value: -2, left: null, right: null },
    ]);
    expect(tree.nodes.find((node) => node.id === '0')?.label).toBe('0');
    expect(tree.nodes.find((node) => node.id === '1')?.label).toBe('-2');
    expect(treeFromRecords([]).roots).toEqual([]);
    expect(treeFromArrays([7], [-1], [-1], 1, 0).roots).toEqual(['0']);
  });

  it('空孩子与越界根产生可读诊断', () => {
    const tree = treeFromArrays([1], [-1], [-1], 1, 4);
    expect(tree.roots).toEqual([]);
    expect(tree.diagnostics[0]).toContain('根下标');
    const missing = treeFromRecords([{ id: 0, value: 1, left: 8 }]);
    expect(missing.diagnostics[0]).toContain('不存在');
    expect(missing.complete).toBe(false);
  });
});
