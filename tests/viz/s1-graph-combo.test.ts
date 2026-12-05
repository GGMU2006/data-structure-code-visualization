import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SceneSvg } from '@/viz/SceneSvg';
import { graphFromMatrix } from '@shared/semantic';
import { graphScene } from '@shared/semanticScene';

describe('S1 零权/负权/无边哨兵最终 SVG', () => {
  it('零权、负权、显式无边哨兵与自环全部保留可读文本', () => {
    const graph = graphFromMatrix(
      [
        [0, 0, -3],
        [-999, 0, 2],
        [-999, -999, 0],
      ],
      3,
      { directed: true, zeroIsEdge: true, noEdge: -999, selfLoops: true },
    );
    const html = renderToStaticMarkup(createElement(SceneSvg, { scene: graphScene(graph) }));
    for (const text of ['0', '-3', '2']) expect(html).toContain(text);
    expect(html).not.toContain('-999');
    expect(html).toContain('marker-end');
  });
});
