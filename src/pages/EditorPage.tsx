import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PanelSpec } from '@shared/scene';
import type { Trace } from '@shared/trace';
import { createTraceView, outputAt } from '@shared/trace';
import { collectPanels, parseDirectives } from '@shared/directives';
import { CodeViewer } from '@/components/CodeViewer';
import { Chip, EmptyState, NeonButton, Panel } from '@/components/ui';
import { TEMPLATES } from '@/editor/templates';
import { projectFromTemplate, useProject } from '@/state/project';
import { useSettings } from '@/state/settings';
import { PlayerBar } from '@/player/PlayerBar';
import { buildKeyframes } from '@/player/keyframes';
import { usePlayer } from '@/player/usePlayer';
import { SceneSvg } from '@/viz/SceneSvg';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { inferPanels } from '@/viz/inferPanels';

const LANGUAGES = [
  { id: 'c', label: 'C', enabled: true },
  { id: 'cpp', label: 'C++', enabled: true },
  { id: 'python', label: 'Python', enabled: false },
] as const;

type LanguageId = (typeof LANGUAGES)[number]['id'];

function requestId(): string {
  return `edit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function EditorPage() {
  const project = useProject((state) => state.project);
  const activeId = useProject((state) => state.activeId);
  const setActive = useProject((state) => state.setActive);
  const updateSource = useProject((state) => state.updateSource);
  const addFile = useProject((state) => state.addFile);
  const removeFile = useProject((state) => state.removeFile);
  const setEntry = useProject((state) => state.setEntry);
  const loadProject = useProject((state) => state.loadProject);
  const fontSize = useSettings((state) => state.fontSize);

  const [trace, setTrace] = useState<Trace | null>(null);
  const [panels, setPanels] = useState<PanelSpec[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [breakpoints, setBreakpoints] = useState<number[]>([]);
  const [pythonReady, setPythonReady] = useState(false);
  const requestRef = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    window.codeverse
      ?.engineInfo()
      .then((info) => {
        if (alive) setPythonReady(info.python);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const languages = useMemo(
    () => LANGUAGES.map((language) => (language.id === 'python' ? { ...language, enabled: pythonReady } : language)),
    [pythonReady],
  );

  const activeFile = project.files.find((file) => file.id === activeId) ?? project.files[0];
  const entryFile = project.files.find((file) => file.id === project.entryId) ?? project.files[0];

  const player = usePlayer(trace);
  const view = useMemo(() => (trace ? createTraceView(trace) : null), [trace]);
  const step = player.step;
  const objects = useMemo(() => (view ? view.objectAt(player.index) : new Map()), [view, player.index]);
  const focus = useMemo(
    () =>
      step
        ? buildFocus(step)
        : { vars: new Set<string>(), cells: new Map<string, Set<number>>(), matrixCells: new Map<string, Set<string>>() },
    [step],
  );
  const specs = useMemo<PanelSpec[]>(() => {
    const hasFrames = panels.some((panel) => panel.kind === 'frames');
    return hasFrames ? panels : [...panels, { id: 'frames', kind: 'frames', label: '调用栈', options: {} }];
  }, [panels]);

  const scenes = useMemo(() => {
    if (!step) return [];
    return specs.map((spec) => ({ spec, scene: buildPanel({ step, index: player.index, objects, spec, focus }) }));
  }, [specs, step, player.index, objects, focus]);

  const output = useMemo(() => (trace ? outputAt(trace.steps, player.index) : ''), [trace, player.index]);
  const keyframes = useMemo(() => (trace ? buildKeyframes(trace.steps) : []), [trace]);

  const run = useCallback(async () => {
    if (!entryFile) return;
    const reqId = requestId();
    requestRef.current = reqId;
    setRunning(true);
    setError(null);
    console.log('[editor] run start', project.language, entryFile.id, Date.now() % 1000000);
    try {
      if (!window.codeverse?.runEngine) throw new Error('引擎宿主尚未接入');
      const result = await window.codeverse.runEngine({
        reqId,
        language: project.language,
        files: project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
        entry: entryFile.id,
        stdin: '',
        limits: { maxTraceSteps: 4000, maxExecSteps: 200000, timeMs: 6000 },
      });
      if (requestRef.current !== reqId) return;
      setTrace(result);
      setStale(false);
      const declared = collectPanels(parseDirectives(entryFile.source));
      setPanels(declared.length > 0 ? declared : inferPanels(result));
      console.log('[editor] run done', result.steps.length, result.error?.message ?? 'ok', Date.now() % 1000000);
    } catch (caught) {
      if (requestRef.current !== reqId) return;
      const message = caught instanceof Error ? caught.message : String(caught);
      console.log('[editor] run failed', message);
      setError(message);
      setTrace(null);
    } finally {
      console.log('[editor] run finally', Date.now() % 1000000);
      if (requestRef.current === reqId) setRunning(false);
    }
  }, [project, entryFile]);

  const stop = useCallback(() => {
    if (requestRef.current) void window.codeverse?.cancelEngine(requestRef.current);
    requestRef.current = null;
    setRunning(false);
  }, []);

  const onChange = useCallback(
    (value: string) => {
      if (!activeFile) return;
      updateSource(activeFile.id, value);
      if (trace) setStale(true);
    },
    [activeFile, trace, updateSource],
  );

  const switchLanguage = useCallback(
    (language: LanguageId) => {
      if (language === project.language) return;
      const template = TEMPLATES.find((item) => item.language === language);
      if (!template) {
        setError('暂无可用的示例模板');
        return;
      }
      loadProject({ ...projectFromTemplate(template), language });
      setTrace(null);
      setPanels([]);
      setStale(false);
      setError(null);
    },
    [project.language, loadProject],
  );

  const loadTemplate = useCallback(
    (templateId: string) => {
      const template = TEMPLATES.find((item) => item.id === templateId);
      if (!template) return;
      loadProject(projectFromTemplate(template));
      setTrace(null);
      setPanels([]);
      setStale(false);
      setError(null);
    },
    [loadProject],
  );

  useEffect(() => {
    setBreakpoints([]);
  }, [activeFile?.id]);

  // 截图/回归脚本可通过 ?autorun=1 自动运行一次，验证引擎闭环
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const templateId = params.get('template');
    if (!templateId) return;
    const template = TEMPLATES.find((item) => item.id === templateId);
    if (!template) return;
    loadProject(projectFromTemplate(template));
    setTrace(null);
    setPanels([]);
    setStale(false);
    setError(null);
  }, [loadProject]);

  const autorunRef = useRef(false);
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autorun') !== '1') return;
    if (autorunRef.current) return;
    autorunRef.current = true;
    // 等模板加载/状态稳定后再运行（模板通过 ?template= 指定）
    const timer = window.setTimeout(() => void runRef.current(), 900);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleBreakpoint = useCallback((line: number) => {
    setBreakpoints((current) => (current.includes(line) ? current.filter((item) => item !== line) : [...current, line]));
  }, []);

  const jumpKeyframe = useCallback(
    (direction: 1 | -1) => {
      const current = player.index;
      if (direction === 1) {
        const next = keyframes.find((keyframe) => keyframe.rawIndex > current);
        if (next) player.jumpToRaw(next.rawIndex);
      } else {
        const previous = [...keyframes].reverse().find((keyframe) => keyframe.rawIndex < current);
        if (previous) player.jumpToRaw(previous.rawIndex);
      }
    },
    [keyframes, player],
  );

  const activeLine = trace && !stale && step && step.file === activeFile?.id ? step.line : undefined;
  const note = step?.explain?.note;

  return (
    <div className="page page--editor-page">
      <header className="editor-toolbar">
        <div className="editor-toolbar__left">
          <span className="kicker">CODE → ANIMATION / 自定义代码</span>
          <div className="editor-toolbar__title">
            <strong>{project.name}</strong>
            <span className="mono dim">{entryFile?.path ?? 'main.c'}</span>
            {stale && <Chip tone="amber">代码已修改 · 请重新运行</Chip>}
            {!stale && trace && <Chip tone="green">已生成 {trace.steps.length} 步轨迹</Chip>}
          </div>
        </div>
        <div className="editor-toolbar__actions">
          <select
            className="editor-select"
            value=""
            onChange={(event) => {
              loadTemplate(event.target.value);
              event.target.value = '';
            }}
            aria-label="载入示例模板"
          >
            <option value="">载入示例模板…</option>
            {TEMPLATES.filter((template) => template.language === project.language).map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
          <div className="seg">
            {languages.map((language) => (
              <button
                key={language.id}
                type="button"
                className={`seg__item${project.language === language.id ? ' is-active' : ''}`}
                disabled={!language.enabled}
                title={language.enabled ? language.label : 'Python 运行时未安装（pnpm fetch:python）'}
                onClick={() => switchLanguage(language.id)}
              >
                {language.label}
              </button>
            ))}
          </div>
          {running ? (
            <NeonButton variant="danger" onClick={stop}>
              停止
            </NeonButton>
          ) : (
            <NeonButton variant="primary" onClick={() => void run()}>
              运行
            </NeonButton>
          )}
        </div>
      </header>

      <div className="editor-body">
        <aside className="editor-filepane">
          <div className="editor-filepane__head">
            <span>资源管理器</span>
            <button type="button" className="mini-btn" title="新建文件" onClick={addFile}>
              +
            </button>
          </div>
          <ul className="file-list">
            {project.files.map((file) => (
              <li key={file.id} className={`file-list__item${file.id === activeFile?.id ? ' is-active' : ''}`}>
                <button type="button" className="file-list__main" onClick={() => setActive(file.id)}>
                  <span className={`file-badge file-badge--${project.language === 'python' ? 'py' : 'c'}`}>
                    {project.language === 'python' ? 'PY' : 'C'}
                  </span>
                  <span className="file-list__name">{file.path}</span>
                  {file.id === project.entryId && <span className="file-list__entry">入口</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className="editor-filepane__actions">
            <button type="button" className="mini-btn" disabled={activeFile?.id === project.entryId} onClick={() => activeFile && setEntry(activeFile.id)}>
              设为入口
            </button>
            <button type="button" className="mini-btn" disabled={project.files.length <= 1} onClick={() => activeFile && removeFile(activeFile.id)}>
              删除
            </button>
          </div>
          <div className="editor-filepane__hint dim">
            自定义代码支持 `@note` / `@panel` 指令注释；未声明时按变量类型自动生成面板。
          </div>
        </aside>

        <section className="editor-main">
          <div className="editor-tabs">
            {project.files.map((file) => (
              <button
                key={file.id}
                type="button"
                className={`editor-tab${file.id === activeFile?.id ? ' is-active' : ''}`}
                onClick={() => setActive(file.id)}
              >
                {file.path}
              </button>
            ))}
            <span className="editor-tabs__spacer" />
            <span className="editor-tabs__hint mono">{project.language.toUpperCase()}</span>
          </div>
          <div className="editor-code">
            <CodeViewer
              source={activeFile?.source ?? ''}
              language={project.language === 'python' ? 'python' : 'cpp'}
              fontSize={fontSize}
              readOnly={false}
              onChange={onChange}
              activeLine={activeLine}
              breakpoints={breakpoints}
              onToggleBreakpoint={toggleBreakpoint}
            />
          </div>
          <div className="editor-console">
            <header>
              <span>OUTPUT</span>
              {error && <span className="editor-console__error">{error}</span>}
            </header>
            <pre>{output || (running ? '运行中…' : '// 运行后在这里查看程序输出')}</pre>
          </div>
        </section>

        <section className="editor-vizpane">
          {note && (
            <div className="player__note">
              <span className="player__note-icon" aria-hidden>
                ✦
              </span>
              <span>{note}</span>
            </div>
          )}
          {trace?.error && (
            <div className="player__error">
              <strong>运行出错</strong>
              <p>
                {trace.error.file}:{trace.error.line} · {trace.error.message}
              </p>
              {trace.error.hint && <p className="dim">{trace.error.hint}</p>}
            </div>
          )}
          {scenes.length > 0 ? (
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
          ) : (
            <EmptyState
              icon="⟡"
              title={running ? '正在录制执行轨迹…' : '运行后显示动画'}
              description="左侧编辑代码，右侧会同步展示变量、数组、链表、树、图与调用栈；支持单步与回放。"
            />
          )}
          {trace?.stats && (
            <div className="player__stats">
              <span>步数 {trace.stats.steps}</span>
              <span>最大栈深 {trace.stats.maxDepth}</span>
              <span>写入 {trace.stats.writes}</span>
            </div>
          )}
        </section>
      </div>

      <div className="editor-footer">
        <PlayerBar player={player} keyframes={keyframes} onJumpKeyframe={jumpKeyframe} />
      </div>
    </div>
  );
}
