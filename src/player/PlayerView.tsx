import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PanelSpec } from '@shared/scene';
import type { Trace } from '@shared/trace';
import { createTraceView, outputAt } from '@shared/trace';
import { CodeViewer } from '@/components/CodeViewer';
import { SceneSvg } from '@/viz/SceneSvg';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { findFirstMeaningfulStep } from '@/viz/startIndex';
import { useSettings } from '@/state/settings';
import { PlayerBar } from './PlayerBar';
import { usePlayer } from './usePlayer';
import { buildKeyframes } from './keyframes';

export interface PlayerFile {
  id: string;
  path: string;
  source: string;
}

export interface PlayerViewProps {
  trace: Trace;
  files: PlayerFile[];
  panels: PanelSpec[];
  title?: string;
  subtitle?: string;
  /** 外部传入的初始面板项（例如 OJ 链接、说明），渲染在右侧底部 */
  sideContent?: ReactNode;
}

export function PlayerView({ trace, files, panels, title, subtitle, sideContent }: PlayerViewProps) {
  const fontSize = useSettings((state) => state.fontSize);
  const view = useMemo(() => createTraceView(trace), [trace]);

  const effectivePanels = useMemo<PanelSpec[]>(() => {
    const hasFrames = panels.some((panel) => panel.kind === 'frames');
    return hasFrames ? panels : [...panels, { id: 'frames', kind: 'frames', label: '调用栈', options: {} }];
  }, [panels]);

  const startIndex = useMemo(() => findFirstMeaningfulStep(trace, effectivePanels), [trace, effectivePanels]);
  const player = usePlayer(trace, startIndex);
  const step = player.step;
  const objects = useMemo(() => view.objectAt(player.index), [view, player.index]);
  const focus = useMemo(() => buildFocus(step ?? { i: 0, file: '', line: 1, kind: 'end', frames: [], dirty: [], removed: [] }), [step]);

  const scenes = useMemo(() => {
    if (!step) return [];
    return effectivePanels.map((spec) => ({
      spec,
      scene: buildPanel({ step, index: player.index, objects, spec, focus }),
    }));
  }, [effectivePanels, step, player.index, objects, focus]);

  const output = useMemo(() => outputAt(trace.steps, player.index), [trace.steps, player.index]);
  const keyframes = useMemo(() => buildKeyframes(trace.steps), [trace.steps]);

  const activeFile = useMemo(() => {
    const fileId = step?.file;
    return files.find((file) => file.id === fileId) ?? files[0];
  }, [files, step?.file]);

  const [breakpoints, setBreakpoints] = useState<number[]>([]);
  const toggleBreakpoint = useCallback((line: number) => {
    setBreakpoints((current) => (current.includes(line) ? current.filter((item) => item !== line) : [...current, line]));
  }, []);

  const jumpKeyframe = useCallback(
    (direction: 1 | -1) => {
      const current = player.index;
      if (direction === 1) {
        const next = keyframes.find((Keyframe) => Keyframe.rawIndex > current);
        if (next) player.jumpToRaw(next.rawIndex);
      } else {
        const previous = [...keyframes].reverse().find((item) => item.rawIndex < current);
        if (previous) player.jumpToRaw(previous.rawIndex);
      }
    },
    [keyframes, player],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        player.toggle();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        player.next();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        player.prev();
      } else if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        player.reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player]);

  const note = step?.explain?.note;
  const stats = trace.stats;

  return (
    <div className="player">
      <section className="player__code">
        <header className="player__code-head">
          <div>
            {title && <h2 className="player__title">{title}</h2>}
            {subtitle && <p className="player__subtitle">{subtitle}</p>}
          </div>
          <div className="player__code-meta">
            <span className="mono">{activeFile?.path ?? 'main.c'}</span>
            <span className="mono dim">L{step?.line ?? 1}</span>
          </div>
        </header>
        <div className="player__editor">
          <CodeViewer
            source={activeFile?.source ?? ''}
            activeLine={step?.line}
            language={trace.meta.language === 'python' ? 'python' : 'cpp'}
            fontSize={fontSize}
            breakpoints={breakpoints}
            onToggleBreakpoint={toggleBreakpoint}
          />
        </div>
      </section>

      <section className="player__viz">
        {trace.error && (
          <div className="player__error">
            <strong>运行出错</strong>
            <p>
              {trace.error.file}:{trace.error.line} · {trace.error.message}
            </p>
            {trace.error.hint && <p className="dim">{trace.error.hint}</p>}
          </div>
        )}
        {note && (
          <div className="player__note">
            <span className="player__note-icon" aria-hidden>
              ✦
            </span>
            <span>{note}</span>
          </div>
        )}
        <div className="viz-stack">
          {scenes.map(({ spec, scene }) => (
            <article key={spec.id} className="viz-card">
              <header className="viz-card__head">
                <span className="viz-card__title">{spec.label ?? spec.id}</span>
                <span className="viz-card__caption mono">{scene.caption ?? spec.kind}</span>
              </header>
              <div className="viz-card__body">
                <SceneSvg scene={scene} />
              </div>
            </article>
          ))}
        </div>
        <div className="player__console">
          <header>OUTPUT</header>
          <pre>{output || '// 程序还没有输出'}</pre>
        </div>
        {sideContent}
        {stats && (
          <div className="player__stats">
            <span>步数 {stats.steps}</span>
            <span>最大栈深 {stats.maxDepth}</span>
            <span>写入 {stats.writes}</span>
            <span>交换 {stats.swaps}</span>
          </div>
        )}
      </section>

      <PlayerBar player={player} keyframes={keyframes} onJumpKeyframe={jumpKeyframe} />
    </div>
  );
}
