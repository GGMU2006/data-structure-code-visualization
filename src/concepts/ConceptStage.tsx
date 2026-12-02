import { useEffect, useMemo, useRef, useState } from 'react';
import type { ConceptEdge, ConceptFrame, ConceptNode, ConceptScene, ConceptTone } from '@content/concepts/scene-types';

const TONE_COLOR: Record<ConceptTone, string> = {
  cyan: 'var(--accent)',
  amber: 'var(--accent-3)',
  violet: 'var(--accent-2)',
  green: 'var(--ok)',
  muted: 'var(--text-3)',
};

function nodeCenter(node: ConceptNode): { x: number; y: number } {
  if (node.kind === 'circle') return { x: node.x, y: node.y };
  const w = node.w ?? 118;
  const h = node.h ?? 56;
  return { x: node.x + w / 2, y: node.y + h / 2 };
}

function NodeShape({ node, focused }: { node: ConceptNode; focused: boolean }) {
  const tone = node.tone ?? 'cyan';
  const color = TONE_COLOR[tone];
  const className = `concept-node${focused ? ' is-focus' : ''}`;
  if (node.kind === 'label') {
    return (
      <g className={className}>
        <text x={node.x} y={node.y} className="concept-node__label" fill={color}>
          {node.label}
        </text>
        {node.sub && (
          <text x={node.x} y={node.y + 18} className="concept-node__sub" fill="var(--text-3)">
            {node.sub}
          </text>
        )}
      </g>
    );
  }
  if (node.kind === 'circle') {
    const r = node.w ? node.w / 2 : 30;
    return (
      <g className={className}>
        <circle cx={node.x} cy={node.y} r={r} fill="color-mix(in srgb, var(--bg-2) 92%, transparent)" stroke={color} strokeWidth={1.6} />
        <text x={node.x} y={node.y + 4} textAnchor="middle" className="concept-node__label" fill={color}>
          {node.label}
        </text>
        {node.sub && (
          <text x={node.x} y={node.y + r + 16} textAnchor="middle" className="concept-node__sub" fill="var(--text-3)">
            {node.sub}
          </text>
        )}
      </g>
    );
  }
  const w = node.w ?? (node.kind === 'pill' ? 110 : 118);
  const h = node.h ?? (node.kind === 'pill' ? 42 : 56);
  const radius = node.kind === 'pill' ? h / 2 : 8;
  return (
    <g className={className}>
      <rect
        x={node.x}
        y={node.y}
        width={w}
        height={h}
        rx={radius}
        fill="color-mix(in srgb, var(--bg-2) 92%, transparent)"
        stroke={color}
        strokeWidth={1.6}
      />
      <text x={node.x + w / 2} y={node.y + (node.sub ? h / 2 - 5 : h / 2 + 4)} textAnchor="middle" className="concept-node__label" fill={color}>
        {node.label}
      </text>
      {node.sub && (
        <text x={node.x + w / 2} y={node.y + h / 2 + 14} textAnchor="middle" className="concept-node__sub" fill="var(--text-3)">
          {node.sub}
        </text>
      )}
    </g>
  );
}

function EdgeLine({ edge, nodes, focused }: { edge: ConceptEdge; nodes: Map<string, ConceptNode>; focused: boolean }) {
  const from = nodes.get(edge.from);
  const to = nodes.get(edge.to);
  if (!from || !to) return null;
  const a = nodeCenter(from);
  const b = nodeCenter(to);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const color = edge.tone ? TONE_COLOR[edge.tone] : 'var(--line-strong)';
  return (
    <g className={`concept-edge${focused ? ' is-focus' : ''}`}>
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={color}
        strokeWidth={focused ? 2.4 : 1.4}
        strokeDasharray={edge.dashed ? '5 4' : undefined}
        markerEnd="url(#concept-arrow)"
      />
      {edge.label && (
        <g>
          <rect x={mx - edge.label.length * 5 - 4} y={my - 19} width={edge.label.length * 10 + 8} height={16} rx={4} fill="var(--bg-0)" opacity={0.85} />
          <text x={mx} y={my - 7} textAnchor="middle" className="concept-edge__label" fill={color}>
            {edge.label}
          </text>
        </g>
      )}
    </g>
  );
}

function changedIds(current: ConceptFrame, previous?: ConceptFrame): Set<string> {
  if (current.highlight) return new Set(current.highlight);
  const previousMap = new Map(previous?.nodes.map((node) => [node.id, node]) ?? []);
  const changed = new Set<string>();
  for (const node of current.nodes) {
    const old = previousMap.get(node.id);
    if (!old || old.x !== node.x || old.y !== node.y || old.label !== node.label || old.sub !== node.sub || old.tone !== node.tone) {
      changed.add(node.id);
    }
  }
  return changed;
}

export function ConceptStage({ scene }: { scene: ConceptScene }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;

  useEffect(() => {
    setFrame(0);
    setPlaying(true);
  }, [scene]);

  useEffect(() => {
    if (!playing || scene.frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % scene.frames.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [playing, scene.frames.length]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.code === 'Space') {
        event.preventDefault();
        setPlaying((value) => !value);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setFrame((value) => Math.min(scene.frames.length - 1, value + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setFrame((value) => Math.max(0, value - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scene.frames.length]);

  const current = scene.frames[Math.min(frame, scene.frames.length - 1)];
  const previous = frame > 0 ? scene.frames[frame - 1] : undefined;
  const focus = useMemo(() => (frame === 0 ? new Set<string>() : changedIds(current, previous)), [current, previous, frame]);
  const nodes = useMemo(() => new Map(current?.nodes.map((node) => [node.id, node]) ?? []), [current]);

  if (!current) return null;

  return (
    <div className="concept-stage-v2">
      <div className="concept-stage-v2__caption">
        <div className="concept-stage-v2__head">
          <span className="mono">{String(frame + 1).padStart(2, '0')} / {String(scene.frames.length).padStart(2, '0')}</span>
          <strong>{current.title}</strong>
          {current.operation && <span className="concept-stage-v2__operation">{current.operation}</span>}
        </div>
        <p>{current.note}</p>
        <div className="concept-stage-v2__controls">
          <button type="button" className="mini-btn" onClick={() => setFrame((value) => Math.max(0, value - 1))} disabled={frame === 0}>
            ← 上一步
          </button>
          <button type="button" className="mini-btn" onClick={() => setPlaying((value) => !value)}>
            {playing ? '暂停' : '播放'}
          </button>
          <span className="dim concept-stage-v2__hint">Space 播放/暂停 · ← → 单步</span>
          <button type="button" className="mini-btn" onClick={() => setFrame((value) => Math.min(scene.frames.length - 1, value + 1))} disabled={frame >= scene.frames.length - 1}>
            下一步 →
          </button>
          <div className="concept-stage-v2__dots">
            {scene.frames.map((item, index) => (
              <button
                key={item.title}
                type="button"
                className={`concept-stage-v2__dot${index === frame ? ' is-active' : ''}`}
                onClick={() => setFrame(index)}
                aria-label={`跳到第 ${index + 1} 步：${item.title}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="concept-stage-v2__canvas">
        <svg viewBox={`0 0 ${scene.width} ${scene.height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={current.title}>
          <defs>
            <marker id="concept-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--line-strong)" />
            </marker>
            <pattern id="concept-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="var(--line)" strokeWidth="0.5" opacity="0.35" />
            </pattern>
          </defs>
          <rect width={scene.width} height={scene.height} fill="url(#concept-grid)" opacity="0.5" />
          {current.edges?.map((edge, index) => (
            <EdgeLine
              key={`${frame}-${edge.from}-${edge.to}-${index}`}
              edge={edge}
              nodes={nodes}
              focused={focus.has(edge.from) && focus.has(edge.to)}
            />
          ))}
          {current.nodes.map((node) => <NodeShape key={`${frame}-${node.id}`} node={node} focused={focus.has(node.id)} />)}
        </svg>
      </div>
    </div>
  );
}
