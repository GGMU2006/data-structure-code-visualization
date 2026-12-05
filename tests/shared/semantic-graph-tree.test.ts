import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SceneSvg } from '@/viz/SceneSvg';
import { graphFromAdjList, graphFromEdgeList, graphFromMatrix, treeFromArrays, treeFromRecords } from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';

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

  it('有向平行边逐条保留，不按端点合并丢权重', () => {
    const graph = graphFromEdgeList(
      [
        { from: 0, to: 1, weight: 7 },
        { from: 0, to: 1, weight: 9 },
      ],
      2,
      { directed: true },
    );
    expect(graph.edges).toHaveLength(2);
    expect(graph.edges.map((edge) => edge.weight?.text).sort()).toEqual(['7', '9']);
  });

  it('自环、零权与负权都保留真实文本', () => {    const graph = graphFromMatrix(
      [
        [-1, 0, -3],
        [-1, 0, 2],
        [-1, -1, 0],
      ],
      3,
      { directed: true, zeroIsEdge: true, noEdge: -1, selfLoops: true },
    );
    const texts = graph.edges.map((edge) => edge.weight?.text);
    expect(texts).toEqual(expect.arrayContaining(['0', '-3', '2']));
    expect(graph.edges.some((edge) => edge.source === '2' && edge.target === '2')).toBe(true);
  });

  it('三种表示生成同一最小图场景', () => {
    const scenes = [
      graphScene(graphFromMatrix(matrix, 4, { directed: true, noEdge: 0 })),
      graphScene(graphFromAdjList(adjacency, 4, { directed: true })),
      graphScene(graphFromEdgeList(edges, 4, { directed: true })),
    ];
    const shape = scenes.map((scene) => ({
      nodes: scene.nodes.map((node) => [node.id, node.label, node.sub]),
      edges: scene.edges.map((edge) => [edge.from, edge.to, edge.shape, edge.label]),
    }));
    expect(shape[1]).toEqual(shape[0]);
    expect(shape[2]).toEqual(shape[0]);
    expect(scenes[0].edges.every((edge) => edge.shape === 'arrow')).toBe(true);
  });
});

describe('G0 树两种表示归一', () => {
  const records = [
    { id: 0, value: 1, left: 1, right: 2 },
    { id: 1, value: 2, left: 3, right: null },
    { id: 2, value: 2, left: null, right: null },
    { id: 3, value: 4, left: null, right: null },
  ];
  const values = [1, 2, 2, 4];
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
    expect(pointer.nodes.filter((node) => node.label === '2')).toHaveLength(2);
  });

  it('1 起点的节点池保留真实下标和左右关系', () => {
    const tree = treeFromArrays([0, 1, 2, 3], [0, 2, -1, -1], [0, 3, -1, -1], 4, 1, { base: 1 });
    expect(tree.roots).toEqual(['1']);
    expect(tree.nodes.map((node) => node.id)).toEqual(['1', '2', '3']);
    expect(tree.nodes.find((node) => node.id === '1')).toMatchObject({ label: '1', left: '2', right: '3' });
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

  it('环和共享子节点给出诊断，不无限递归或伪装成普通树', () => {
    const cycle = treeFromRecords([
      { id: 0, value: 1, left: 1, right: null },
      { id: 1, value: 2, left: 0, right: null },
    ]);
    expect(cycle.roots).toHaveLength(0);
    expect(cycle.complete).toBe(false);
    expect(cycle.diagnostics.join(' ')).toContain('未找到根');
    const shared = treeFromRecords([
      { id: 0, value: 1, left: 1, right: 2 },
      { id: 1, value: 2, left: 3, right: null },
      { id: 2, value: 3, left: 3, right: null },
      { id: 3, value: 4, left: null, right: null },
    ]);
    expect(shared.complete).toBe(false);
    expect(shared.diagnostics.join(' ')).toContain('多个父节点');
  });

  it('仅左/仅右孩子布局位置和 L/R 标签可区分', () => {
    const leftOnly = treeScene(treeFromRecords([
      { id: 0, value: 1, left: 1, right: null },
      { id: 1, value: 2, left: null, right: null },
    ]));
    const rightOnly = treeScene(treeFromRecords([
      { id: 0, value: 1, left: null, right: 1 },
      { id: 1, value: 2, left: null, right: null },
    ]));
    const center = (scene: ReturnType<typeof treeScene>, id: string) => {
      const node = scene.nodes.find((item) => item.id === id)!;
      return node.x + node.w / 2;
    };
    expect(center(leftOnly, 'tree-node-1')).toBeLessThan(center(leftOnly, 'tree-node-0'));
    expect(center(rightOnly, 'tree-node-1')).toBeGreaterThan(center(rightOnly, 'tree-node-0'));
    expect(leftOnly.edges.find((edge) => edge.label === 'L')).toBeDefined();
    expect(rightOnly.edges.find((edge) => edge.label === 'R')).toBeDefined();
    const html = renderToStaticMarkup(createElement(SceneSvg, { scene: rightOnly }));
    expect(html).toContain('>R</text>');
  });

  it('空孩子与越界根产生可读诊断', () => {    const tree = treeFromArrays([1], [-1], [-1], 1, 4);
    expect(tree.roots).toEqual([]);
    expect(tree.diagnostics[0]).toContain('根下标');
    const missing = treeFromRecords([{ id: 0, value: 1, left: 8 }]);
    expect(missing.diagnostics[0]).toContain('不存在');
    expect(missing.complete).toBe(false);
  });

  it('指针树与节点池数组生成同一树场景', () => {
    const a = treeScene(treeFromRecords(records));
    const b = treeScene(treeFromArrays(values, left, right, 4, 0));
    expect(b.nodes.map((node) => [node.id, node.label, node.sub])).toEqual(
      a.nodes.map((node) => [node.id, node.label, node.sub]),
    );
    expect(b.edges.map((edge) => [edge.from, edge.to, edge.label])).toEqual(
      a.edges.map((edge) => [edge.from, edge.to, edge.label]),
    );
    expect(a.edges.map((edge) => edge.label)).toEqual(expect.arrayContaining(['L', 'R']));
  });

  it('树结构插入后根/子关系变化可重建，旧快照不被改写', () => {
    const before = treeScene(treeFromRecords(records));
    const grown = treeScene(
      treeFromRecords([
        ...records,
        { id: 4, value: 5, left: null, right: null },
      ].map((record) => (record.id === 3 ? { ...record, right: 4 } : record))),
    );
    expect(before.nodes).toHaveLength(4);
    expect(grown.nodes).toHaveLength(5);
    expect(grown.nodes.find((node) => node.id === 'tree-node-3')?.sub).toBe('3');
    expect(grown.edges.some((edge) => edge.from === 'tree-node-3' && edge.to === 'tree-node-4' && edge.label === 'R')).toBe(true);
    expect(before.nodes.find((node) => node.id === 'tree-node-3')).toBeDefined();
    expect(before.edges.some((edge) => edge.to === 'tree-node-4')).toBe(false);
  });
});
