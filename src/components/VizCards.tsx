/** 可视化卡片列表 + 缩放/图例工具栏，算法详情页与编辑器共用。 */

import { useRef, useState } from 'react';
import type { PanelSpec, Scene } from '@shared/scene';
import { SceneSvg } from '@/viz/SceneSvg';
import { useSettings } from '@/state/settings';

export interface VizItem {
  spec: PanelSpec;
  scene: Scene;
}

export function VizToolbar({
  zoom,
  onZoom,
  onFit,
  panels,
  activePanel = 'all',
  onPanelChange,
}: {
  zoom: number;
  onZoom: (value: number) => void;
  onFit?: () => void;
  panels?: Array<{ id: string; label: string }>;
  activePanel?: string;
  onPanelChange?: (id: string) => void;
}) {
  const step = zoom <= 0.3 ? 0.05 : zoom <= 1 ? 0.1 : 0.25;
  return (
    <div className="viz-toolbar">
      <span className="viz-toolbar__hint">
        <span className="viz-dot viz-dot--read" /> 访问
        <span className="viz-dot viz-dot--write" /> 修改
        <span className="viz-dot viz-dot--focus" /> 焦点
      </span>
      {panels && panels.length > 0 && onPanelChange && (
        <select
          className="viz-panel-select"
          value={activePanel}
          title="只显示一个面板，避免多图挤在一起"
          onChange={(event) => onPanelChange(event.target.value)}
        >
          <option value="all">全部面板（{panels.length}）</option>
          {panels.map((panel) => (
            <option key={panel.id} value={panel.id}>
              {panel.label}
            </option>
          ))}
        </select>
      )}
      <span className="viz-toolbar__spacer" />
      {onFit && (
        <button type="button" className="mini-btn" onClick={onFit} title="缩放到当前面板全部可见">
          全览
        </button>
      )}
      <span className="viz-toolbar__label mono">ZOOM</span>
      <button type="button" className="mini-btn" onClick={() => onZoom(Math.max(0.1, Number((zoom - step).toFixed(2))))} title="缩小（最小 10%）">
        −
      </button>
      <button type="button" className="mini-btn" onClick={() => onZoom(1)} title="恢复 100%">
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" className="mini-btn" onClick={() => onZoom(Math.min(4, Number((zoom + step).toFixed(2))))} title="放大（最大 400%）">
        +
      </button>
    </div>
  );
}

/**
 * 计算“全览”缩放：把当前 .viz-stack 的总高度压进可视容器。
 * 图表高度随宽度线性缩放，因此目标比例 = 当前比例 × 可用高度 / 当前总高度。
 */
export function computeFitZoom(container: HTMLElement | null, zoom: number): number {
  if (!container) return zoom;
  const stack = container.querySelector('.viz-stack') as HTMLElement | null;
  if (!stack) return zoom;
  const available = container.clientHeight - 36;
  const height = stack.scrollHeight;
  if (available <= 0 || height <= 0) return zoom;
  if (height <= available) return 1;
  return Math.min(1, Math.max(0.1, Number(((available / height) * zoom).toFixed(2))));
}

export function VizCards({ items, zoom }: { items: VizItem[]; zoom: number }) {
  const [framesCollapsed, setFramesCollapsed] = useState(false);
  const [framesFullscreen, setFramesFullscreen] = useState(false);
  const [framesOffset, setFramesOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  return (
    <div className="viz-stack">
      {items.map(({ spec, scene }) => {
        const isFrames = spec.kind === 'frames';
        const isCollapsed = isFrames && framesCollapsed;
        const isFullscreen = isFrames && framesFullscreen;
        return (
          <article
            key={spec.id}
            className={`viz-card${isFrames ? ' viz-card--frames' : ''}${isCollapsed ? ' is-collapsed' : ''}${isFullscreen ? ' is-fullscreen' : ''}`}
            style={isFrames && !isFullscreen ? { transform: `translate(${framesOffset.x}px, ${framesOffset.y}px)` } : undefined}
          >
            <header className="viz-card__head">
              <span className="viz-card__title">{spec.label ?? spec.id}</span>
              <span className="viz-card__caption mono">{scene.caption ?? spec.kind}</span>
              {isFrames && (
                <div className="viz-card__actions">
                  <button
                    type="button"
                    className="mini-btn viz-drag"
                    title="按住拖动调用栈"
                    onPointerDown={(event) => {
                      dragRef.current = {
                        x: event.clientX,
                        y: event.clientY,
                        ox: framesOffset.x,
                        oy: framesOffset.y,
                      };
                      event.currentTarget.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={(event) => {
                      if (!dragRef.current) return;
                      setFramesOffset({
                        x: dragRef.current.ox + event.clientX - dragRef.current.x,
                        y: dragRef.current.oy + event.clientY - dragRef.current.y,
                      });
                    }}
                    onPointerUp={() => {
                      dragRef.current = null;
                    }}
                  >
                    拖动
                  </button>
                  <button type="button" className="mini-btn" onClick={() => setFramesCollapsed((value) => !value)}>
                    {framesCollapsed ? '展开' : '折叠'}
                  </button>
                  <button type="button" className="mini-btn" onClick={() => setFramesFullscreen((value) => !value)}>
                    {framesFullscreen ? '退出全屏' : '全屏'}
                  </button>
                  {(framesOffset.x !== 0 || framesOffset.y !== 0) && (
                    <button type="button" className="mini-btn" onClick={() => setFramesOffset({ x: 0, y: 0 })}>
                      复位
                    </button>
                  )}
                </div>
              )}
            </header>
            {!isCollapsed && (
              <div className="viz-card__body">
                <div className="scene-zoom" style={{ width: `${zoom * 100}%` }}>
                  <SceneSvg scene={scene} />
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function useVizZoom(): [number, (value: number) => void] {
  const zoom = useSettings((state) => state.vizZoom);
  const setVizZoom = useSettings((state) => state.setVizZoom);
  return [zoom, setVizZoom];
}
