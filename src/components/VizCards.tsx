/** 可视化卡片列表 + 缩放/图例工具栏，算法详情页与编辑器共用。 */

import type { PanelSpec, Scene } from '@shared/scene';
import { SceneSvg } from '@/viz/SceneSvg';
import { useSettings } from '@/state/settings';

export interface VizItem {
  spec: PanelSpec;
  scene: Scene;
}

export function VizToolbar({ zoom, onZoom }: { zoom: number; onZoom: (value: number) => void }) {
  return (
    <div className="viz-toolbar">
      <span className="viz-toolbar__hint">
        <span className="viz-dot viz-dot--read" /> 访问
        <span className="viz-dot viz-dot--write" /> 修改
        <span className="viz-dot viz-dot--focus" /> 焦点
      </span>
      <span className="viz-toolbar__spacer" />
      <span className="viz-toolbar__label mono">ZOOM</span>
      <button type="button" className="mini-btn" onClick={() => onZoom(Math.max(0.8, Number((zoom - 0.1).toFixed(2))))} title="缩小">
        −
      </button>
      <button type="button" className="mini-btn" onClick={() => onZoom(1)} title="恢复 100%">
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" className="mini-btn" onClick={() => onZoom(Math.min(2, Number((zoom + 0.1).toFixed(2))))} title="放大">
        +
      </button>
    </div>
  );
}

export function VizCards({ items, zoom }: { items: VizItem[]; zoom: number }) {
  return (
    <div className="viz-stack">
      {items.map(({ spec, scene }) => (
        <article key={spec.id} className="viz-card">
          <header className="viz-card__head">
            <span className="viz-card__title">{spec.label ?? spec.id}</span>
            <span className="viz-card__caption mono">{scene.caption ?? spec.kind}</span>
          </header>
          <div className="viz-card__body">
            <div className="scene-zoom" style={{ width: `${zoom * 100}%` }}>
              <SceneSvg scene={scene} />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function useVizZoom(): [number, (value: number) => void] {
  const zoom = useSettings((state) => state.vizZoom);
  const setVizZoom = useSettings((state) => state.setVizZoom);
  return [zoom, setVizZoom];
}
