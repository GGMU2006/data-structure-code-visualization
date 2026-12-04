import { useState } from 'react';
import { SceneSvg } from '@/viz/SceneSvg';
import { graphFromAdjList, graphFromEdgeList, graphFromMatrix, treeFromArrays, treeFromRecords } from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';

const CONTEXTS = [
  { id: 'editor', label: '编辑器' },
  { id: 'teaching', label: '教学动画' },
  { id: 'problem', label: '题库动画' },
] as const;

const GRAPH = graphFromMatrix(
  [
    [0, 2, 5, 0],
    [0, 0, 3, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  4,
  { directed: true, noEdge: 0 },
);
const GRAPH_LIST = graphFromAdjList([[[1, 2], [2, 5]], [[2, 3]], [], []], 4, { directed: true });
const GRAPH_EDGES = graphFromEdgeList(
  [
    { from: 0, to: 1, weight: 2 },
    { from: 0, to: 2, weight: 5 },
    { from: 1, to: 2, weight: 3 },
  ],
  4,
  { directed: true },
);
const TREE = treeFromRecords([
  { id: 0, value: 1, left: 1, right: 2 },
  { id: 1, value: 2, left: 3, right: null },
  { id: 2, value: 3, left: null, right: null },
  { id: 3, value: 4, left: null, right: null },
]);
const TREE_ARRAY = treeFromArrays([1, 2, 3, 4], [1, 3, -1, -1], [2, -1, -1, -1], 4, 0);

export function G0LabPage() {
  const [context, setContext] = useState<(typeof CONTEXTS)[number]['id']>('editor');
  return (
    <div className="page">
      <header className="algo-header">
        <div>
          <div className="kicker">G0 / SHARED SEMANTIC VIEW</div>
          <h1 className="page-title">图与树三入口原型</h1>
          <p className="page-desc">同一逻辑模型在编辑器、教学动画、题库动画三个上下文中共享图/树视图。</p>
        </div>
      </header>
      <div className="algo-variant-switch" role="group" aria-label="入口">
        {CONTEXTS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`algo-variant-switch__item${context === item.id ? ' is-active' : ''}`}
            aria-pressed={context === item.id}
            onClick={() => setContext(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <section className="panel" style={{ padding: 16 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>最小图：矩阵 / 邻接表 / 边表</h2>
        <p className="dim">三份存储都归一为同一 GraphSnapshot；当前上下文：{CONTEXTS.find((item) => item.id === context)?.label}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          <SceneSvg scene={graphScene(GRAPH)} />
          <SceneSvg scene={graphScene(GRAPH_LIST)} />
          <SceneSvg scene={graphScene(GRAPH_EDGES)} />
        </div>
      </section>
      <section className="panel" style={{ padding: 16, marginTop: 12 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>最小树：指针记录 / 节点池数组</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          <SceneSvg scene={treeScene(TREE)} />
          <SceneSvg scene={treeScene(TREE_ARRAY)} />
        </div>
      </section>
    </div>
  );
}
