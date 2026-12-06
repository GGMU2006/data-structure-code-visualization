import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PanelSpec } from '@shared/scene';
import type { Trace } from '@shared/trace';
import { createTraceView, outputAt } from '@shared/trace';
import { CodeViewer } from '@/components/CodeViewer';
import { Splitter } from '@/components/Splitter';
import { VizCards, VizToolbar, useVizZoom, computeFitZoom } from '@/components/VizCards';
import { VariableStrip } from './VariableStrip';
import { TraceStatus } from './TraceStatus';
import { describeOperation } from './operation';
import { buildPanel } from '@/viz/buildPanel';
import { activeStoryBeatIndex, buildStoryBeats } from '@/viz/storyboard';
import { buildFocus } from '@/viz/focus';
import { findFirstMeaningfulStep } from '@/viz/startIndex';
import { buildStepChanges, EMPTY_CHANGES } from '@/viz/changes';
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
  /** 播放步变化时通知外部，用于三入口 Binding 证据同步 */
  onStepChange?: (stepIndex: number) => void;
  /** 纯知识点模式：隐藏代码区与控制台，只保留动画、讲解与播放条 */
  visualOnly?: boolean;
}

export function PlayerView({ trace, files, panels, title, subtitle, sideContent, visualOnly = false, onStepChange }: PlayerViewProps) {
  const fontSize = useSettings((state) => state.fontSize);
  const view = useMemo(() => createTraceView(trace), [trace]);

  const effectivePanels = useMemo<PanelSpec[]>(() => {
    const hasFrames = panels.some((panel) => panel.kind === 'frames');
    return hasFrames ? panels : [...panels, { id: 'frames', kind: 'frames', label: '调用栈', options: {} }];
  }, [panels]);

  const [activePanel, setActivePanel] = useState('all');
  const visiblePanels = useMemo(
    () => (activePanel === 'all' ? effectivePanels : effectivePanels.filter((panel) => panel.id === activePanel)),
    [effectivePanels, activePanel],
  );
  useEffect(() => {
    if (activePanel !== 'all' && !effectivePanels.some((panel) => panel.id === activePanel)) setActivePanel('all');
  }, [effectivePanels, activePanel]);

  const startIndex = useMemo(() => findFirstMeaningfulStep(trace, effectivePanels), [trace, effectivePanels]);
  const player = usePlayer(trace, startIndex);
  const step = player.step;
  useEffect(() => {
    onStepChange?.(player.index);
  }, [onStepChange, player.index]);
  const objects = useMemo(() => view.objectAt(player.index), [view, player.index]);
  const previousObjects = useMemo(
    () => view.objectAt(Math.max(0, player.index - 1)),
    [view, player.index],
  );
  const changes = useMemo(
    () => (step ? buildStepChanges(step, previousObjects, objects) : EMPTY_CHANGES),
    [step, previousObjects, objects],
  );
  const focus = useMemo(() => buildFocus(step ?? { i: 0, file: '', line: 1, kind: 'end', frames: [], dirty: [], removed: [] }), [step]);

  const scenes = useMemo(() => {
    if (!step) return [];
    return visiblePanels.map((spec) => ({
      spec,
      scene: buildPanel({ step, index: player.index, objects, spec, focus, changes }),
    }));
  }, [visiblePanels, step, player.index, objects, focus, changes]);

  const output = useMemo(() => outputAt(trace.steps, player.index), [trace.steps, player.index]);
  const operation = useMemo(() => (step ? describeOperation(step, objects) : undefined), [step, objects]);
  const keyframes = useMemo(() => buildKeyframes(trace.steps), [trace.steps]);

  const activeFile = useMemo(() => {
    const fileId = step?.file;
    return files.find((file) => file.id === fileId) ?? files[0];
  }, [files, step?.file]);

  const [breakpoints, setBreakpoints] = useState<number[]>([]);
  const [showFinalOutput, setShowFinalOutput] = useState(false);
  useEffect(() => setShowFinalOutput(false), [trace]);
  const displayOutput = showFinalOutput && trace.output !== undefined ? trace.output : output;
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
      } else if (event.key === 'Home') {
        event.preventDefault();
        player.reset();
      } else if (event.key === 'End') {
        event.preventDefault();
        player.jumpToRaw(Math.max(0, trace.steps.length - 1));
      } else if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        player.reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player, trace.steps.length]);

  const note = step?.explain?.note;
  const storyBeats = useMemo(() => buildStoryBeats(trace), [trace]);
  const activeStoryBeat = useMemo(() => activeStoryBeatIndex(storyBeats, player.index), [player.index, storyBeats]);
  const stats = trace.stats;
  const split = useSettings((state) => state.codeVizSplit);
  const setSplit = useSettings((state) => state.setCodeVizSplit);
  const [zoom, setZoom] = useVizZoom();
  const vizRef = useRef<HTMLElement>(null);
  const fitViz = useCallback(() => setZoom(computeFitZoom(vizRef.current, zoom)), [setZoom, zoom]);

  return (
    <div className={`player${visualOnly ? ' player--viz-only' : ''}`} style={{ ['--code-split' as string]: String(split) }}>
      {!visualOnly && (
        <>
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

          <Splitter value={split} onChange={setSplit} label="调整代码与可视化的宽度" />
        </>
      )}

      <section className="player__viz" ref={vizRef}>
        <VizToolbar
          zoom={zoom}
          onZoom={setZoom}
          onFit={fitViz}
          panels={effectivePanels.map((panel) => ({ id: panel.id, label: panel.label ?? panel.id }))}
          activePanel={activePanel}
          onPanelChange={setActivePanel}
        />
        {operation && (
          <div className={`operation-banner operation-banner--${operation.kind}`}>
            <span className="operation-banner__kind">{operation.kind.toUpperCase()}</span>
            <span>{operation.text}</span>
          </div>
        )}
        {step && <VariableStrip step={step} objects={objects} />}
        <TraceStatus trace={trace} showFinal={showFinalOutput} onToggleFinal={() => setShowFinalOutput((value) => !value)} />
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
        {storyBeats.length >= 2 && (
          <div className="player__storyboard" aria-label="教学分镜">
            <header className="player__storyboard-head">
              <span>教学分镜</span>
              <span className="dim">{storyBeats.length} 个阶段 · 点击跳到对应讲解</span>
            </header>
            <div className="player__storyboard-list">
              {storyBeats.map((beat, index) => (
                <button
                  key={`${beat.raw}-${index}`}
                  type="button"
                  className={`player__storyboard-beat${activeStoryBeat === index ? ' is-active' : ''}`}
                  onClick={() => player.jumpToRaw(beat.raw)}
                  title={`第 ${beat.raw + 1} 步 · L${beat.line}`}
                >
                  <span className="player__storyboard-index">{index + 1}</span>
                  <span>{beat.note}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <VizCards items={scenes} zoom={zoom} />
        {!visualOnly && (
          <div className="player__console">
            <header>
              {showFinalOutput
                ? trace.meta.outputTruncated
                  ? 'OUTPUT · 已保留输出（截断）'
                  : trace.meta.completed !== true
                    ? 'OUTPUT · 已保留输出（未跑完）'
                    : 'OUTPUT · 完整执行'
                : 'OUTPUT'}
            </header>
            <pre>{displayOutput || '// 程序还没有输出'}</pre>
          </div>
        )}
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

      <PlayerBar player={player} keyframes={keyframes} onJumpKeyframe={jumpKeyframe} onSeekRaw={player.jumpToRaw} />
    </div>
  );
}
