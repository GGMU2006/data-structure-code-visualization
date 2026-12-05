import type { Scene, SceneEdge, SceneNode } from '@shared/scene';

function clip(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
}

function charsFor(width: number, fontPx: number): number {
  return Math.max(2, Math.floor(width / (fontPx * 0.62)));
}

const SHAPE_CLASS: Record<string, string> = {
  cell: 'scene-cell',
  node: 'scene-box',
  frame: 'scene-frame',
  label: 'scene-label',
  bar: 'scene-bar',
  chip: 'scene-chip',
};

const EDGE_CLASS: Record<string, string> = {
  pointer: 'scene-edge scene-edge--pointer',
  edge: 'scene-edge scene-edge--edge',
  thread: 'scene-edge scene-edge--thread',
  dash: 'scene-edge scene-edge--dash',
  arrow: 'scene-edge scene-edge--edge',
};

function stateClass(state?: string): string {
  return state ? ` is-${state}` : '';
}

function markerFor(edge: SceneEdge): string | undefined {
  if (edge.shape === 'edge') return undefined;
  if (edge.shape === 'thread') return 'url(#cv-arrow-thread)';
  if (edge.shape === 'dash') return 'url(#cv-arrow-danger)';
  if (edge.state === 'selected') return 'url(#cv-arrow-ok)';
  if (edge.state === 'active' || edge.state === 'focus') return 'url(#cv-arrow-accent)';
  if (edge.state === 'dead') return 'url(#cv-arrow-danger)';
  return 'url(#cv-arrow-idle)';
}

function edgePath(from: SceneNode, to: SceneNode, edge: SceneEdge): string {
  const start = { x: from.x + from.w, y: from.y + from.h / 2 };
  const end = { x: to.x, y: to.y + to.h / 2 };
  if (edge.shape === 'thread' || edge.shape === 'dash') {
    const sink = end.y > start.y ? 1 : -1;
    const lift = 26 + Math.abs(end.x - start.x) * 0.08;
    return `M ${start.x} ${start.y} C ${start.x + 18} ${start.y + sink * lift}, ${end.x - 18} ${end.y + sink * lift}, ${end.x} ${end.y}`;
  }
  if (Math.abs(start.y - end.y) < 8) {
    const mid = (start.x + end.x) / 2;
    return `M ${start.x} ${start.y} C ${mid} ${start.y}, ${mid} ${end.y}, ${end.x} ${end.y}`;
  }
  if (end.y < start.y) {
    return `M ${start.x} ${start.y} C ${start.x + 22} ${start.y - 18}, ${end.x - 22} ${end.y - 18}, ${end.x} ${end.y}`;
  }
  const bend = Math.max(20, Math.min(60, Math.abs(end.x - start.x) * 0.3));
  return `M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - 6} ${end.y}, ${end.x} ${end.y}`;
}

function renderNode(node: SceneNode) {
  const className = `${SHAPE_CLASS[node.shape] ?? 'scene-box'}${stateClass(node.state)}`;
  const key = node.id;
  if (node.shape === 'label') {
    return (
      <text
        key={key}
        x={node.x + node.w / 2}
        y={node.y + node.h / 2 + 4}
        className={`scene-text scene-text--label${stateClass(node.state)}`}
        textAnchor="middle"
      >
        {clip(node.label, charsFor(node.w, 10))}
      </text>
    );
  }

  const rectProps = {
    x: node.x,
    y: node.y,
    width: Math.max(1, node.w),
    height: Math.max(1, node.h),
    rx: node.shape === 'chip' ? node.h / 2 : 7,
  };

  if (node.shape === 'frame') {
    const lines = node.lines ?? [];
    return (
      <g key={key} className={className}>
        <rect {...rectProps} className="scene-shape" />
        <text x={node.x + 10} y={node.y + 17} className="scene-text scene-text--title">
          {clip(node.label, charsFor(node.w - 80, 11))}
        </text>
        <text x={node.x + node.w - 10} y={node.y + 17} className="scene-text scene-text--dim" textAnchor="end">
          {node.sub}
        </text>
        <line x1={node.x + 8} x2={node.x + node.w - 8} y1={node.y + 23} y2={node.y + 23} className="scene-divider" />
        {lines.map((line, index) => (
          <text key={`${key}-${index}`} x={node.x + 10} y={node.y + 37 + index * 13} className="scene-text scene-text--line">
            {clip(line, charsFor(node.w - 20, 9.5))}
          </text>
        ))}
      </g>
    );
  }

  if (node.shape === 'bar') {
    return (
      <g key={key} className={className}>
        <rect {...rectProps} className="scene-shape" />
        <text x={node.x + node.w / 2} y={node.y - 5} className="scene-text scene-text--value" textAnchor="middle">
          {clip(node.label, charsFor(node.w, 10))}
        </text>
        {node.sub !== undefined && (
          <text x={node.x + node.w / 2} y={node.y + node.h + 12} className="scene-text scene-text--dim" textAnchor="middle">
            {node.sub}
          </text>
        )}
      </g>
    );
  }

  const centerX = node.x + node.w / 2;
  const hasSubInside = node.shape === 'node' || node.shape === 'chip';

  return (
    <g key={key} className={className}>
      <rect {...rectProps} className="scene-shape" />
      <text
        x={centerX}
        y={hasSubInside && node.sub ? node.y + node.h / 2 - 2 : node.y + node.h / 2 + 4}
        className={`scene-text scene-text--value${node.shape === 'chip' ? ' scene-text--chip' : ''}`}
        textAnchor="middle"
      >
        {clip(node.label, charsFor(node.w - 8, node.shape === 'cell' ? 12 : 11))}
      </text>
      {hasSubInside && node.sub && (
        <text x={centerX} y={node.y + node.h / 2 + 12} className="scene-text scene-text--dim" textAnchor="middle">
          {clip(node.sub, charsFor(node.w - 6, 8.5))}
        </text>
      )}
      {node.shape === 'cell' && node.sub !== undefined && (
        <text x={centerX} y={node.y + node.h + 12} className="scene-text scene-text--dim" textAnchor="middle">
          {node.sub}
        </text>
      )}
    </g>
  );
}

/** 超过该尺寸的场景按 1:1 绘制并由容器滚动，避免整体缩小后标签不可读。 */
const FIT_MAX_W = 720;
const FIT_MAX_H = 340;

export function SceneSvg({ scene, className = '', scale }: { scene: Scene; className?: string; scale?: number }) {
  const byId = new Map(scene.nodes.map((node) => [node.id, node]));
  const large = scene.width > FIT_MAX_W || scene.height > FIT_MAX_H;
  const ratio = scale !== undefined && scale > 0 ? scale : 1;
  const style = large
    ? {
        width: Math.round(scene.width * ratio),
        height: Math.round(scene.height * ratio),
        maxHeight: 'none',
        flex: '0 0 auto',
      }
    : scene.width > 900
      ? { minWidth: scene.width }
      : undefined;
  return (
    <svg
      className={`scene${large ? ' scene--fixed' : ''} ${className}`.trim()}
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      style={style}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={scene.caption ?? '数据结构可视化'}
      data-scene-width={scene.width}
      data-scene-height={scene.height}
      data-scene-scale={large ? ratio : 1}
    >
      <defs>
        <marker id="cv-arrow-idle" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="scene-arrow scene-arrow--idle" />
        </marker>
        <marker id="cv-arrow-accent" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="scene-arrow scene-arrow--accent" />
        </marker>
        <marker id="cv-arrow-ok" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="scene-arrow scene-arrow--ok" />
        </marker>
        <marker id="cv-arrow-thread" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="scene-arrow scene-arrow--violet" />
        </marker>
        <marker id="cv-arrow-danger" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="scene-arrow scene-arrow--danger" />
        </marker>
      </defs>
      <g className="scene-edges">
        {scene.edges.map((edge) => {
          const from = byId.get(edge.from);
          const to = byId.get(edge.to);
          if (!from || !to) return null;
          return (
            <g key={edge.id}>
              <path
                d={edgePath(from, to, edge)}
                className={`${EDGE_CLASS[edge.shape] ?? 'scene-edge'}${stateClass(edge.state)}`}
                markerEnd={markerFor(edge)}
              >
                <title>{edge.label ?? edge.shape}</title>
              </path>
              {edge.label && (edge.shape === 'edge' || edge.shape === 'arrow' || (edge.shape === 'pointer' && (edge.label === 'L' || edge.label === 'R'))) && (
                <text
                  x={(from.x + from.w / 2 + to.x + to.w / 2) / 2}
                  y={(from.y + from.h / 2 + to.y + to.h / 2) / 2 - 6}
                  className="scene-edge-label"
                  textAnchor="middle"
                >
                  {edge.label}
                </text>
              )}
            </g>
          );
        })}
      </g>
      <g className="scene-nodes">{scene.nodes.map((node) => renderNode(node))}</g>
    </svg>
  );
}
