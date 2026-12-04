import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SceneSvg } from '@/viz/SceneSvg';
import { graphFromMatrix } from '@shared/semantic';
import { graphScene } from '@shared/semanticScene';

describe('SceneSvg 图渲染检查', () => {
  it('无向边不画箭头，权重以文字显示', () => {
    const graph = graphFromMatrix(
      [
        [0, 10, 30],
        [10, 0, 15],
        [30, 15, 0],
      ],
      3,
      { directed: false, noEdge: 0 },
    );
    const html = renderToStaticMarkup(createElement(SceneSvg, { scene: graphScene(graph) }));
    expect(html).not.toContain('marker-end');
    expect(html).toContain('10');
    expect(html).toContain('15');
    expect(html).toContain('30');
  });

  it('有向边保留箭头', () => {
    const graph = graphFromMatrix(
      [
        [0, 7],
        [0, 0],
      ],
      2,
      { directed: true, noEdge: 0 },
    );
    const html = renderToStaticMarkup(createElement(SceneSvg, { scene: graphScene(graph) }));
    expect(html).toContain('marker-end');
    expect(html).toContain('7');
  });

  it('0、1、负数与大整数权重都直接显示文字', () => {
    const nodes = [0, 1, 2, 3].map((index) => ({
      id: `n${index}`,
      shape: 'node' as const,
      x: 20 + index * 90,
      y: 60,
      w: 40,
      h: 28,
      label: String(index),
    }));
    const edges = [
      { id: 'e0', shape: 'edge' as const, from: 'n0', to: 'n1', label: '0' },
      { id: 'e1', shape: 'edge' as const, from: 'n1', to: 'n2', label: '1' },
      { id: 'e2', shape: 'edge' as const, from: 'n2', to: 'n3', label: '-3' },
      { id: 'e3', shape: 'edge' as const, from: 'n0', to: 'n3', label: '9007199254740993' },
    ];
    const html = renderToStaticMarkup(createElement(SceneSvg, { scene: { width: 420, height: 160, nodes, edges } }));
    expect(html).not.toContain('marker-end');
    for (const label of ['0', '1', '-3', '9007199254740993']) expect(html).toContain(label);
  });
});
