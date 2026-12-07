import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PanelSpec } from '@shared/scene';
import type { Trace } from '@shared/trace';
import { createTraceView, outputAt } from '@shared/trace';
import { collectPanels, parseDirectives } from '@shared/directives';
import { CodeViewer } from '@/components/CodeViewer';
import { Splitter } from '@/components/Splitter';
import { VizCards, VizToolbar, useVizZoom, computeFitZoom } from '@/components/VizCards';
import { BindingEvidence } from '@/player/BindingEvidence';
import { graphBindingFromTrace, treeBindingFromTrace, type StructureBinding } from '@shared/binding';
import { loadEditorBinding, saveEditorBinding, type EditorBindingConfig } from '@/editor/bindingConfig';
import { resolveEditorBinding } from '@/editor/bindingResolve';
import { bindingCandidates } from '@/editor/bindingCandidates';
import { BindingForm } from '@/editor/BindingForm';
import { firstInputNumber, inputChangedSinceRun } from '@/editor/runInput';
import { createImportGate } from '@/editor/importGate';
import { nativeExecutionEnabled } from '@/app/nativeFlag';
import { VariableStrip } from '@/player/VariableStrip';
import { TraceStatus } from '@/player/TraceStatus';
import { describeOperation } from '@/player/operation';
import { Chip, EmptyState, NeonButton } from '@/components/ui';
import { TEMPLATES } from '@/editor/templates';
import { savedAlgorithmInput } from './algorithmInput';
import { useRouter } from '@/app/router';
import { projectFromTemplate, useProject, type Project } from '@/state/project';
import { getAlgorithm } from '@content/catalog/registry';
import { lintPython } from '@/editor/pythonLint';
import { pickRunFile } from '@/editor/runTarget';
import { analyzeCppProject } from '@/editor/cppSupport';
import { copyText } from '@/utils/clipboard';
import type { EditorMarker } from '@/editor/diagnostics';
import { useSettings } from '@/state/settings';
import { PlayerBar } from '@/player/PlayerBar';
import { buildKeyframes, nextKeyframeVisible } from '@/player/keyframes';
import { usePlayer } from '@/player/usePlayer';
import { describeRunResult, describeStaleReason, type RunResultMeta } from '@/editor/runResult';
import { describeModeChip, noToolchainMessage } from '@/editor/runMode';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { findFirstMeaningfulStep } from '@/viz/startIndex';
import { buildStepChanges, EMPTY_CHANGES } from '@/viz/changes';
import { inferPanels } from '@/viz/inferPanels';
import { readEditorLimitsOverride, resolveEditorLimits } from '@/editor/limits';

const LANGUAGES = [
  { id: 'c', label: 'C', enabled: true },
  { id: 'cpp', label: 'C++', enabled: true },
  { id: 'python', label: 'Python', enabled: false },
] as const;

type LanguageId = (typeof LANGUAGES)[number]['id'];

function requestId(): string {
  return `edit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function breakpointKey(file: string, line: number): string {
  return `${file}:${line}`;
}

/** 这些 C++ 特性只有真实 g++ 能处理，动画子集无法执行。 */

function findBreakpointHit(trace: Trace, fromIndex: number, breakpoints: Set<string>): number {
  for (let index = Math.max(0, fromIndex); index < trace.steps.length; index += 1) {
    const step = trace.steps[index];
    if (step.kind !== 'line') continue;
    if (breakpoints.has(breakpointKey(step.file, step.line))) return index;
  }
  return -1;
}

let pendingImportBackup: Project | null = null;

export function EditorPage({ algo, variant, template, sampleInput }: { algo?: string; variant?: string; template?: string; sampleInput?: string }) {
  const { replace } = useRouter();
  const project = useProject((state) => state.project);
  const projectRef = useRef(project);
  projectRef.current = project;
  const importBackupStdinRef = useRef('');
  const [importBackup, setImportBackup] = useState<Project | null>(pendingImportBackup);
  const consumedAlgoGate = useRef(createImportGate());
  const consumedTemplateGate = useRef(createImportGate());
  const activeId = useProject((state) => state.activeId);
  const setActive = useProject((state) => state.setActive);
  const updateSource = useProject((state) => state.updateSource);
  const updateStdin = useProject((state) => state.updateStdin);
  const addFile = useProject((state) => state.addFile);
  const removeFile = useProject((state) => state.removeFile);
  const renameFile = useProject((state) => state.renameFile);
  const setEntry = useProject((state) => state.setEntry);
  const switchLanguage = useProject((state) => state.switchLanguage);
  const loadProject = useProject((state) => state.loadProject);
  const fontSize = useSettings((state) => state.fontSize);
  const split = useSettings((state) => state.editorSplit);
  const setSplit = useSettings((state) => state.setEditorSplit);
  const [zoom, setZoom] = useVizZoom();
  const vizRef = useRef<HTMLElement>(null);
  const [activePanel, setActivePanel] = useState('all');

  const [trace, setTrace] = useState<Trace | null>(null);
  const [runId, setRunId] = useState('editor-pending');
  const [savedBinding, setSavedBinding] = useState<EditorBindingConfig | null>(null);
  const [panels, setPanels] = useState<PanelSpec[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** 源码被改过（与 stdin 无关的那一半“过期”判断） */
  const [sourceStale, setSourceStale] = useState(false);
  /** 本次 trace 实际使用的 stdin；null 表示还没成功运行过 */
  const [lastRunInput, setLastRunInput] = useState<string | null>(null);
  /** 最近一次动画结果的归属：runId、输入长度、步数（S2-02） */
  const [traceMeta, setTraceMeta] = useState<RunResultMeta | null>(null);
  /** 最近一次真实编译结果的归属；与动画分开存，切换显示时不会互相冒充 */
  const [compileMeta, setCompileMeta] = useState<RunResultMeta | null>(null);
  /** 运行时保存的结构配置签名；用来判断“结构配置改过、旧结果不再对应当前配置” */
  const [runConfigKey, setRunConfigKey] = useState<string | null>(null);
  const [pythonReady, setPythonReady] = useState(false);
  const [cxxReady, setCxxReady] = useState(false);
  const [compileBusy, setCompileBusy] = useState(false);
  const [compileOutput, setCompileOutput] = useState<string | null>(null);
  const [outputCopied, setOutputCopied] = useState(false);
  /**
   * 清掉“结果”本身（轨迹 + 归属 + 运行输入快照 + 配置签名 + 编译输出）。
   * 切换语言/模板、导入算法、恢复导入前工程、运行失败都必须走这里，
   * 否则旧结果的归属行会残留在新工程上（S2-02 P2）。
   */
  const clearResult = useCallback(() => {
    setTrace(null);
    setTraceMeta(null);
    setCompileMeta(null);
    setCompileOutput(null);
    setRunConfigKey(null);
    setLastRunInput(null);
  }, []);
  const [showEditorGuide, setShowEditorGuide] = useState(() => {
    try {
      return localStorage.getItem('codeverse:editor-guide-v1') !== 'done';
    } catch {
      return true;
    }
  });
  const [stdinOpen, setStdinOpen] = useState(false);
  // stdin 归属工程（随工程保存/切换/重启恢复），不再放窗口级 sessionStorage。
  const stdin = project.stdin ?? '';
  const setStdin = useCallback((value: string) => updateStdin(value), [updateStdin]);
  const stdinRef = useRef(stdin);
  stdinRef.current = stdin;
  const [debugActive, setDebugActive] = useState(false);
  const [debugNote, setDebugNote] = useState<string | null>(null);
  const [pendingDebug, setPendingDebug] = useState<{ index: number; note: string } | null>(null);
  const [breakpoints, setBreakpoints] = useState<string[]>([]);
  const [markers, setMarkers] = useState<EditorMarker[]>([]);
  const [linting, setLinting] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const requestRef = useRef<string | null>(null);
  /** 当前真实编译的 reqId：取消时 main 侧按它结束 g++/程序子进程 */
  const compileReqRef = useRef<string | null>(null);
  const realCompileRef = useRef<() => Promise<void>>(async () => undefined);
  const playerRef = useRef<ReturnType<typeof usePlayer> | null>(null);

  useEffect(() => {
    let alive = true;
    window.codeverse
      ?.engineInfo()
      .then((info) => {
        if (alive) {
          setPythonReady(info.python);
          setCxxReady(Boolean(info.cxx));
        }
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
  const runTarget = pickRunFile(project, activeId);
  const runFile = runTarget.file;
  const runIsCurrent = runTarget.isCurrent;
  useEffect(() => {
    setSavedBinding(runFile ? loadEditorBinding(project.name, runFile.id) : null);
  }, [project.name, runFile?.id]);

  const view = useMemo(() => (trace ? createTraceView(trace) : null), [trace]);
  const specs = useMemo<PanelSpec[]>(() => {
    const hasFrames = panels.some((panel) => panel.kind === 'frames');
    return hasFrames ? panels : [...panels, { id: 'frames', kind: 'frames', label: '调用栈', options: {} }];
  }, [panels]);
  const startIndex = useMemo(() => (trace ? findFirstMeaningfulStep(trace, specs) : 0), [trace, specs]);
  const player = usePlayer(trace, startIndex);
  playerRef.current = player;
  const step = player.step;
  // 结果是否过期：源码改过，或当前输入已不是本次运行用的输入（S2-01 输入归属）。
  const inputChanged = inputChangedSinceRun(stdin, lastRunInput);
  const currentConfigKey = savedBinding ? JSON.stringify(savedBinding) : 'auto';
  const configChanged = trace !== null && runConfigKey !== null && runConfigKey !== currentConfigKey;
  const stale = sourceStale || (trace !== null && inputChanged) || configChanged;
  const staleReason = describeStaleReason({ source: sourceStale, input: inputChanged, config: configChanged });
  /** 图/树绑定用的输入：优先用本次运行的快照，避免改输入后按新 n 解释旧轨迹。 */
  const bindingInput = lastRunInput ?? stdin;
  const objects = useMemo(() => (view ? view.objectAt(player.index) : new Map()), [view, player.index]);
  const operation = useMemo(() => (step ? describeOperation(step, objects) : undefined), [step, objects]);
  const previousObjects = useMemo(
    () => (view ? view.objectAt(Math.max(0, player.index - 1)) : new Map()),
    [view, player.index],
  );
  const changes = useMemo(
    () => (step ? buildStepChanges(step, previousObjects, objects) : EMPTY_CHANGES),
    [step, previousObjects, objects],
  );
  const focus = useMemo(
    () =>
      step
        ? buildFocus(step)
        : { vars: new Set<string>(), cells: new Map<string, Set<number>>(), matrixCells: new Map<string, Set<string>>() },
    [step],
  );

  const visibleSpecs = useMemo(
    () => (activePanel === 'all' ? specs : specs.filter((spec) => spec.id === activePanel)),
    [specs, activePanel],
  );  useEffect(() => {
    if (activePanel !== 'all' && !specs.some((spec) => spec.id === activePanel)) setActivePanel('all');
  }, [specs, activePanel]);
  const scenes = useMemo(() => {
    if (!step) return [];
    return visibleSpecs.map((spec) => ({ spec, scene: buildPanel({ step, index: player.index, objects, spec, focus, changes }) }));
  }, [visibleSpecs, step, player.index, objects, focus, changes]);

  const bindingResult = useMemo<{ binding: StructureBinding | null; error: string | null; notice?: string }>(() => {
    if (!trace) return { binding: null, error: null };
    const graphN = firstInputNumber(bindingInput);
    if (savedBinding) {
      // 保存的配置优先按绑定身份解析；身份失效才降级为按名解析，并在 UI 标注（S2-01）。
      const resolution = resolveEditorBinding(trace, player.index, savedBinding, {
        entry: 'editor',
        runId,
        n: graphN !== undefined && graphN > 0 ? graphN : undefined,
      });
      return { binding: resolution.binding, error: resolution.error, notice: resolution.notice };
    }
    const treePanel = panels.find((panel) => panel.kind === 'tree');
    if (treePanel) {
      try {
        return {
          binding: treeBindingFromTrace(trace, player.index, {
            entry: 'editor',
            runId,
            // 面板 id 可能带同名后缀；同时给出变量名与绑定身份，避免按名字回落
            variable: treePanel.variableName ?? treePanel.id,
            variableBindingId: treePanel.bindingId,
          }),
          error: null,
        };
      } catch (caught) {
        return { binding: null, error: caught instanceof Error ? caught.message : String(caught) };
      }
    }
    const graphPanel = panels.find((panel) => panel.kind === 'graphMatrix');
    if (!graphPanel) return { binding: null, error: null };
    const n = firstInputNumber(bindingInput);
    if (n === undefined || n <= 0) return { binding: null, error: null };
    try {
      return {
        binding: graphBindingFromTrace(trace, player.index, {
          entry: 'editor',
          runId,
          variable: graphPanel.variableName ?? graphPanel.id,
          variableBindingId: graphPanel.bindingId,
          n,
          directed: graphPanel.options.directed === '1',
          noEdge: Number(graphPanel.options.noEdge ?? 0),
          selfLoops: graphPanel.options.loops === '1',
        }),
        error: null,
      };
    } catch (caught) {
      return { binding: null, error: caught instanceof Error ? caught.message : String(caught) };
    }
  }, [trace, panels, stdin, player.index, runId, savedBinding]);

  const output = useMemo(() => (trace ? outputAt(trace.steps, player.index) : ''), [trace, player.index]);
  const [showFinalOutput, setShowFinalOutput] = useState(false);
  const saveCurrentBinding = useCallback(() => {
    if (!runFile || !bindingResult.binding) return;
    const binding = bindingResult.binding;
    // 同时保存绑定身份：同名变量跨帧时按名字解析会歧义，身份才能保证重跑仍指向同一容器。
    const config: EditorBindingConfig =
      binding.kind === 'graph'
        ? {
            kind: 'graph',
            variable: binding.variable,
            variableBindingId: binding.variableBindingId,
            n: binding.n,
            directed: binding.directed,
            start: 0,
          }
        : {
            kind: 'tree',
            variable: binding.variable,
            variableBindingId: binding.variableBindingId,
            leftField: binding.leftField,
            rightField: binding.rightField,
          };
    saveEditorBinding(project.name, runFile.id, config);
    setSavedBinding(config);
  }, [bindingResult.binding, project.name, runFile]);
  useEffect(() => setShowFinalOutput(false), [trace]);
  /** 手动绑定：保存配置（含表示法/字段名），清掉“结果属于旧配置”的签名并重算绑定 */
  const applyManualBinding = useCallback(
    (config: EditorBindingConfig) => {
      if (!runFile) return;
      saveEditorBinding(project.name, runFile.id, config);
      setSavedBinding(config);
      setRunConfigKey(JSON.stringify(config));
    },
    [project.name, runFile],
  );
  const clearManualBinding = useCallback(() => {
    if (!runFile) return;
    try {
      localStorage.removeItem(`codeverse:binding:${project.name}:${runFile.id}`);
    } catch {
      // 隐私模式下清除失败不影响本次会话
    }
    setSavedBinding(null);
  }, [project.name, runFile]);
  const displayOutput = showFinalOutput && trace?.output !== undefined ? trace.output : output;
  const keyframes = useMemo(() => (trace ? buildKeyframes(trace.steps) : []), [trace]);

  const breakpointSet = useMemo(() => new Set(breakpoints), [breakpoints]);
  const activeBreakLines = useMemo(
    () =>
      breakpoints
        .filter((key) => key.startsWith(`${activeFile?.id ?? ''}:`))
        .map((key) => Number(key.slice(`${activeFile?.id ?? ''}:`.length)))
        .filter((line) => Number.isFinite(line)),
    [breakpoints, activeFile?.id],
  );

  const run = useCallback(
    async (debug: boolean) => {
      if (!runFile) return;
      const entryCapability = analyzeCppProject(project.files, runFile.id);
      if (project.language === 'cpp' && entryCapability.mode === 'real') {
        setSourceStale(false);
        setLastRunInput(null);
        if (!cxxReady) {
          // 不清 markers：保留引擎语法检查里“这段代码需要真实编译”的提示，
          // 避免点运行后徽章从「语法问题 1」变成「语法检查通过」的假象。
          setError(noToolchainMessage(entryCapability.reason));
          return;
        }
        setMarkers([]);
        setError(`${entryCapability.reason ?? '这段代码需要真实编译器'} 已改用真实 g++ 编译运行。`);
        await realCompileRef.current();
        return;
      }
      const needsInput = /\bscanf\s*\(|cin\s*>>/.test(runFile.source);
      if (needsInput && stdin.trim() === '') {
        setStdinOpen(true);
        setError('当前程序包含 scanf/cin，但输入为空：请先在「输入数据」中填写，否则会读到 0 或直接报错。');
      }
      const reqId = requestId();
      requestRef.current = reqId;
      // 快照一次：这次运行用的是哪份输入，就记哪份，后续改输入不追认。
      const runStdin = stdin;
      setRunning(true);
      setError(null);
      setDebugNote(debug ? '正在编译/执行并命中断点…' : null);
      try {
        if (!window.codeverse?.runEngine) throw new Error('引擎宿主尚未接入');
        const result = await window.codeverse.runEngine({
          reqId,
          language: project.language,
          files: project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
          entry: runFile.id,
          stdin: runStdin,
          limits: resolveEditorLimits(readEditorLimitsOverride()),
        });
        if (requestRef.current !== reqId) return;
        setTrace(result);
        setCompileOutput(null);
        setSourceStale(false);
        setLastRunInput(runStdin);
        setRunConfigKey(savedBinding ? JSON.stringify(savedBinding) : 'auto');
        setTraceMeta({
          runId: reqId,
          mode: 'animate',
          inputLength: runStdin.length,
          steps: result.steps.length,
        });
        setRunId(reqId);
        const declared = collectPanels(parseDirectives(runFile.source));
        setPanels(declared.length > 0 ? declared : inferPanels(result));
        if (result.error) {
          setMarkers([{ severity: 'error', line: result.error.line, message: result.error.message }]);
        }
        setDebugActive(debug);
        if (debug) {
          const hit = findBreakpointHit(result, 0, breakpointSet);
          if (hit >= 0) {
            setPendingDebug({
              index: hit,
              note: `已停在 ${result.steps[hit].file}:${result.steps[hit].line}（断点）`,
            });
          } else {
            setPendingDebug({ index: Math.max(0, result.steps.length - 1), note: '未命中断点，程序已执行完毕' });
          }
        } else {
          setPendingDebug(null);
          setDebugNote(null);
        }
      } catch (caught) {
        if (requestRef.current !== reqId) return;
        const message = caught instanceof Error ? caught.message : String(caught);
        setError(message);
        clearResult();
      } finally {
        // 运行结束（成功/失败）统一在这里清 requestRef 并复位 running：
        // 否则后续 stop()/hadAnimation 判断会命中上一条动画。
        if (requestRef.current === reqId) {
          requestRef.current = null;
          setRunning(false);
        }
      }
    },
    [project, runFile, stdin, breakpointSet, cxxReady],
  );

  const stop = useCallback(() => {
    const hadAnimation = Boolean(requestRef.current);
    const hadCompile = Boolean(compileReqRef.current);
    const animationId = requestRef.current;
    const compileId = compileReqRef.current;
    if (animationId) void window.codeverse?.cancelEngine(animationId);
    if (compileId) void window.codeverse?.cancelEngine(compileId);
    requestRef.current = null;
    compileReqRef.current = null;
    setRunning(false);
    setCompileBusy(false);
    setDebugActive(false);
    setDebugNote(null);
    if (hadAnimation) {
      // 取消后旧轨迹不再代表当前运行：清掉结果并明确告知“已取消执行”，
      // 而不是把上一次（或刚开始那次）的轨迹继续挂在界面上。
      clearResult();
      setSourceStale(false);
      setError('已取消执行');
    }
  }, [clearResult]);

  const onChange = useCallback(
    (value: string) => {
      if (!activeFile) return;
      updateSource(activeFile.id, value);
      if (trace) setSourceStale(true);
      setCompileOutput(null);
    },
    [activeFile, trace, updateSource],
  );

  const runNative = useCallback(async () => {
    if (!runFile || running) return;
    const reqId = requestId();
    requestRef.current = reqId;
    const runStdin = stdin;
    setRunning(true);
    setError(null);
    try {
      if (!window.codeverse?.runEngine) throw new Error('引擎宿主尚未接入');
      const result = await window.codeverse.runEngine({
        reqId,
        language: 'native',
        files: project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
        entry: runFile.id,
        stdin: runStdin,
        limits: { maxTraceSteps: 6000, maxExecSteps: 200000, maxTraceBytes: 16 * 1024 * 1024, timeMs: 30_000 },
      });
      if (requestRef.current !== reqId) return;
      setTrace(result);
      setSourceStale(false);
      setLastRunInput(runStdin);
      setRunId(reqId);
      setPanels(inferPanels(result));
      setMarkers([]);
      setDebugActive(false);
    } catch (caught) {
      if (requestRef.current === reqId) {
        setError(caught instanceof Error ? caught.message : String(caught));
      }
    } finally {
      if (requestRef.current === reqId) {
        requestRef.current = null;
        setRunning(false);
      }
    }
  }, [project, runFile, stdin, running]);

  const realCompile = useCallback(async () => {
    const target = runFile;
    if (!target || project.language !== 'cpp' || !window.codeverse?.compileCpp) return;
    const compileInput = stdin;
    const compileRunId = `compile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    // 取消时 main 侧按这个 id 找 g++/被测程序子进程
    compileReqRef.current = compileRunId;
    setCompileBusy(true);
    setCompileOutput('正在调用 g++（真实 C++17，不生成动画）…');
    // 真实编译会给出自己的诊断；先清掉“已改用真实编译”的提示，避免两行重复占用输出区。
    setError(null);
    try {
      const result = await window.codeverse.compileCpp({
        files: project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
        entry: runFile.id,
        stdin: compileInput,
        mode: 'run',
        reqId: compileRunId,
      });
      // 迟到结果守卫：允许“被停止（ref=null）”的本次结果写回取消文案，
      // 只挡已被另一个编译（B）取代的情况，否则干净会话里取消永远没有结果。
      const current = compileReqRef.current;
      if (current !== null && current !== compileRunId) return;
      const diagnostics = result.diagnostics.filter((item) => item.file === activeFile?.id);
      const hasCompileError = result.diagnostics.some((item) => item.severity === 'error');
      if (diagnostics.length > 0) {
        setMarkers(
          diagnostics.map((item) => ({
            severity: item.severity,
            line: item.line,
            column: item.column,
            message: item.message,
          })),
        );
      }
      setCompileOutput(
        result.error ??
          `${result.ok ? '编译并运行成功' : hasCompileError ? '编译失败' : '运行失败'}\n${result.diagnostics
            .map((item) => `${item.file}:${item.line}:${item.column} ${item.severity}: ${item.message}`)
            .join('\n')}\n\n${result.output || '(程序没有输出)'}`.trim(),
      );
      // 真实编译结果的归属：与动画结果分开标注，避免让人以为生成了轨迹。
      setCompileMeta({ runId: compileRunId, mode: 'real', inputLength: compileInput.length });
    } catch (caught) {
      const current = compileReqRef.current;
      if (current !== null && current !== compileRunId) return;
      setCompileOutput(caught instanceof Error ? caught.message : String(caught));
      setCompileMeta({ runId: compileRunId, mode: 'real', inputLength: compileInput.length });
    } finally {
      // 只有本次编译（或已被停止置空）能收尾；被 B 取代时不能动 B 的 busy/reqId
      const current = compileReqRef.current;
      if (current === null || current === compileRunId) {
        if (current === compileRunId) compileReqRef.current = null;
        setCompileBusy(false);
      }
    }
  }, [runFile, project, stdin, activeFile?.id]);

  realCompileRef.current = realCompile;

  const toggleLanguage = useCallback(
    (language: LanguageId) => {
      if (language === project.language) return;
      if (language === 'python' && !pythonReady) {
        setError('Python 运行时未安装：请先运行 pnpm fetch:python，或使用安装包自带的运行时。');
        return;
      }
      // 每种语言有独立工作区：切换只会加载该语言上次的工程，不会覆盖当前文件
      switchLanguage(language);
      clearResult();
      setPanels([]);
      setDebugActive(false);
      setDebugNote(null);
      setSourceStale(false);
      setLastRunInput(null);
      setError(null);
      setMarkers([]);
      setBreakpoints([]);
    },
    [project.language, pythonReady, switchLanguage],
  );

  const loadTemplate = useCallback(
    (templateId: string) => {
      const template = TEMPLATES.find((item) => item.id === templateId);
      if (!template) return;
      loadProject(projectFromTemplate(template));
      setStdin(template.stdin ?? '');
      clearResult();
      setPanels([]);
      setDebugActive(false);
      setDebugNote(null);
      setSourceStale(false);
      setLastRunInput(null);
      setError(null);
      setMarkers([]);
      setBreakpoints([]);
    },
    [loadProject],
  );

  useEffect(() => {
    setDebugActive(false);
    setDebugNote(null);
  }, [activeFile?.id]);

  // 语法检查：C/C++ 走引擎解析器（含 #include），Python 用静态检查器
  useEffect(() => {
    if (!activeFile) {
      setMarkers([]);
      return;
    }
    let cancelled = false;
    setLinting(true);
    const timer = window.setTimeout(() => {
      const finish = (next: EditorMarker[]) => {
        if (cancelled) return;
        setMarkers(next);
        setLinting(false);
      };
      if (project.language === 'python') {
        finish(lintPython(activeFile.source));
        return;
      }
      if (project.language === 'cpp' && cxxReady && window.codeverse?.compileCpp) {
        window.codeverse
          .compileCpp({
            files: project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
            entry: runFile?.id ?? activeFile.id,
            mode: 'check',
          })
          .then((result) => {
            const next: EditorMarker[] = result.diagnostics
              .filter((diagnostic) => diagnostic.file === activeFile.id)
              .map((diagnostic) => ({
                severity: diagnostic.severity,
                line: diagnostic.line,
                column: diagnostic.column,
                message: diagnostic.message,
              }));
            if (result.error) next.push({ severity: 'error', line: 1, message: result.error });
            finish(next);
          })
          .catch((caught) => finish([{ severity: 'error', line: 1, message: caught instanceof Error ? caught.message : String(caught) }]));
        return;
      }
      if (!window.codeverse?.lintEngine) {
        finish([]);
        return;
      }
      window.codeverse
        .lintEngine({
          language: project.language,
          files: project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
          entry: runFile?.id,
        })
        .then((result) => {
          const next = (result?.diagnostics ?? [])
            .filter((diagnostic) => diagnostic.file === activeFile.id)
            .map((diagnostic) => ({
              severity: diagnostic.severity ?? 'error',
              line: diagnostic.line,
              column: diagnostic.column,
              endColumn: diagnostic.endColumn,
              message: diagnostic.hint ? `${diagnostic.message}\n${diagnostic.hint}` : diagnostic.message,
            }));
          finish(next);
        })
        .catch(() => finish([]));
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeFile?.id, activeFile?.source, project.language, project.files, runFile?.id, cxxReady]);

  const beginRename = useCallback((file: { id: string; path: string }) => {
    setRenamingId(file.id);
    setRenameValue(file.path);
    setRenameError(null);
  }, []);

  const commitRename = useCallback(() => {
    if (!renamingId) return;
    const error = renameFile(renamingId, renameValue);
    if (error) {
      setRenameError(error);
      return;
    }
    setRenamingId(null);
    setRenameError(null);
  }, [renamingId, renameValue, renameFile]);

  const cancelRename = useCallback(() => {
    setRenamingId(null);
    setRenameError(null);
  }, []);

  // 轨迹渲染完成后，再跳到调试命中位置（避免被 usePlayer 的首帧定位覆盖）
  useEffect(() => {
    if (!trace || !pendingDebug) return;
    playerRef.current?.jumpToRaw(pendingDebug.index);
    setDebugNote(pendingDebug.note);
    setPendingDebug(null);
  }, [trace, pendingDebug]);

  // 截图/回归脚本可通过 ?autorun=1 自动运行一次
  const autorunRef = useRef(false);
  const runRef = useRef(run);
  runRef.current = run;
  const compileRef = useRef(realCompile);
  compileRef.current = realCompile;
  useEffect(() => {
    if (!algo) return;
    const importKey = `${algo}:${variant ?? ''}`;
    if (!consumedAlgoGate.current.consume(importKey)) return;
    const meta = getAlgorithm(algo);
    if (!meta) return;
    const activeVariant = variant ? meta.variants?.find((item) => item.id === variant) : undefined;
    const sourceMeta = activeVariant
      ? {
          ...meta,
          files: activeVariant.files,
          entry: activeVariant.entry,
          input: activeVariant.input ?? meta.input,
          expectedOutput: activeVariant.expectedOutput ?? meta.expectedOutput,
        }
      : meta;
    setImportBackup(projectRef.current);
    pendingImportBackup = projectRef.current;
    importBackupStdinRef.current = stdinRef.current;
    loadProject({
      name: sourceMeta.title,
      language: 'cpp',
      entryId: sourceMeta.entry,
      files: Object.entries(sourceMeta.files).map(([path, source]) => ({ id: path, path, source })),
    });
    const presetIndex = sourceMeta.input?.defaultIndex ?? 0;
    setStdin(sampleInput ?? savedAlgorithmInput(sourceMeta.id, sourceMeta.input?.presets[presetIndex]?.text ?? ''));
      clearResult();
    setPanels([]);
    setDebugActive(false);
    setDebugNote(null);
    setSourceStale(false);
    setLastRunInput(null);
    setError(null);
    setMarkers([]);
    setBreakpoints([]);
    replace({ name: 'editor' });
  }, [algo, variant, loadProject, replace]);

  useEffect(() => {
    if (!template || !consumedTemplateGate.current.consume(template)) return;
    const item = TEMPLATES.find((entry) => entry.id === template);
    if (!item) return;
    setImportBackup(projectRef.current);
    pendingImportBackup = projectRef.current;
    importBackupStdinRef.current = stdinRef.current;
    loadProject(projectFromTemplate(item));
    setStdin(item.stdin ?? '');
      clearResult();
    setPanels([]);
    setDebugActive(false);
    setDebugNote(null);
    setSourceStale(false);
    setLastRunInput(null);
    setError(null);
    setMarkers([]);
    setBreakpoints([]);
    replace({ name: 'editor' });
  }, [template, loadProject, replace]);

  const restoreImportBackup = () => {
    if (!importBackup) return;
    loadProject(importBackup);
    setStdin(importBackupStdinRef.current);
    setImportBackup(null);
    pendingImportBackup = null;
      clearResult();
    setPanels([]);
    setDebugActive(false);
    setDebugNote(null);
    setSourceStale(false);
    setLastRunInput(null);
    setError(null);
    setMarkers([]);
    setBreakpoints([]);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autorun') !== '1') return;
    if (autorunRef.current) return;
    autorunRef.current = true;
    const bpParam = params.get('bp');
    if (bpParam) {
      const file = project.files.find((item) => item.id === project.entryId) ?? project.files[0];
      if (file) {
        setBreakpoints(
          bpParam
            .split(',')
            .map((value) => Number(value.trim()))
            .filter((line) => Number.isFinite(line) && line > 0)
            .map((line) => breakpointKey(file.id, line)),
        );
      }
    }
    const debugRun = params.get('debug') === '1';
    const compileRun = params.get('compile') === '1';
    const timer = window.setTimeout(() => {
      void runRef.current(debugRun);
      if (compileRun) window.setTimeout(() => void compileRef.current(), 1800);
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleBreakpoint = useCallback(
    (line: number) => {
      if (!activeFile) return;
      const key = breakpointKey(activeFile.id, line);
      setBreakpoints((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
    },
    [activeFile],
  );

  const continueRun = useCallback(() => {
    if (!trace) return;
    const hit = findBreakpointHit(trace, player.index + 1, breakpointSet);
    if (hit >= 0) {
      player.jumpToRaw(hit);
      setDebugNote(`已停在 ${trace.steps[hit].file}:${trace.steps[hit].line}（断点）`);
    } else {
      player.jumpToRaw(Math.max(0, trace.steps.length - 1));
      setDebugNote('程序执行完毕（没有更多断点）');
    }
  }, [trace, player, breakpointSet]);

  const stepOver = useCallback(() => {
    if (!trace) return;
    const depth = player.step?.frames.length ?? 1;
    let index = player.index + 1;
    while (index < trace.steps.length && trace.steps[index].frames.length > depth) index += 1;
    if (index < trace.steps.length) player.jumpToRaw(index);
    setDebugNote('单步跳过');
  }, [trace, player]);

  const stepInto = useCallback(() => {
    if (!trace) return;
    player.jumpToRaw(Math.min(trace.steps.length - 1, player.index + 1));
    setDebugNote('单步进入');
  }, [trace, player]);

  const stepOut = useCallback(() => {
    if (!trace) return;
    const depth = player.step?.frames.length ?? 1;
    let index = player.index + 1;
    while (index < trace.steps.length && trace.steps[index].frames.length >= depth) index += 1;
    if (index < trace.steps.length) player.jumpToRaw(index);
    setDebugNote('单步跳出');
  }, [trace, player]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.key === 'F5') {
        event.preventDefault();
        if (debugActive && trace) continueRun();
        else void run(true);
      } else if (event.key === 'F9') {
        event.preventDefault();
        const line = player.step?.line;
        if (line && activeFile && player.step?.file === activeFile.id) toggleBreakpoint(line);
      } else if (event.key === 'F10') {
        event.preventDefault();
        if (debugActive) stepOver();
      } else if (event.key === 'F11') {
        event.preventDefault();
        if (debugActive) {
          if (event.shiftKey) stepOut();
          else stepInto();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [debugActive, trace, player, activeFile, toggleBreakpoint, continueRun, stepOver, stepInto, stepOut, run]);

  const jumpKeyframe = useCallback(
    (direction: 1 | -1) => {
      const target = nextKeyframeVisible(keyframes, player.visibleSteps, player.visibleIndex, direction);
      if (target !== null) player.seek(target);
    },
    [keyframes, player],
  );

  const fitViz = useCallback(() => setZoom(computeFitZoom(vizRef.current, zoom)), [setZoom, zoom]);

  const activeLine = trace && !stale && step && step.file === activeFile?.id ? step.line : undefined;
  const note = debugNote ?? step?.explain?.note;
  const capability = project.language === 'cpp' ? analyzeCppProject(project.files, runFile?.id) : { mode: 'animate' as const, features: [] };
  const usesRealCompiler = capability.mode === 'real';
  const modeChip = describeModeChip(capability, cxxReady, project.language);
  /**
   * 输出区当前显示的是哪一份结果：编译输出优先，否则是动画轨迹的归属。
   * 编译进行中不显示（此时 compileOutput 只是“正在调用 g++…”占位，取上一次 compileMeta 会误标）。
   */
  const resultMeta = compileOutput ? (compileBusy ? null : compileMeta) : traceMeta;
  const dismissEditorGuide = () => {
    setShowEditorGuide(false);
    try {
      localStorage.setItem('codeverse:editor-guide-v1', 'done');
    } catch {
      // 隐私模式仍可关闭
    }
  };
  const copyOutput = async () => {
    const text = compileOutput ?? displayOutput ?? '';
    if (!text) return;
    const ok = await copyText(text);
    setOutputCopied(ok);
    window.setTimeout(() => setOutputCopied(false), 1600);
  };

  return (
    <div className="page page--editor-page">
      <header className="editor-toolbar">
        <div className="editor-toolbar__left">
          <span className="kicker">CODE → ANIMATION / 本地执行与调试</span>
          <div className="editor-toolbar__title">
            <strong>{project.name}</strong>
            <span className="mono dim">{runFile?.path ?? 'main.cpp'}</span>
            <Chip
              tone={runTarget.fallbackReason ? 'amber' : 'slate'}
              title={runTarget.fallbackReason ?? '运行/调试会优先执行当前文件'}
            >
              {runTarget.fallbackReason ? '当前文件无 main · 运行入口' : runIsCurrent ? '运行当前文件' : '运行入口文件'}
            </Chip>
            <Chip tone={modeChip.tone} title={modeChip.title}>
              {modeChip.label}
            </Chip>
            {stale && <Chip tone="amber">{staleReason ?? '结果已过期'} · 请重新运行</Chip>}
            {!stale && trace && (
              <Chip tone={trace.meta.truncated ? 'amber' : 'green'}>
                {trace.meta.truncated ? '已录制' : '已生成'} {trace.steps.length} 步{trace.meta.truncated ? ' · 截断' : '轨迹'}
                {lastRunInput !== null && lastRunInput === '' ? ' · 无输入' : ''}
              </Chip>
            )}
            {compileOutput && trace && !compileBusy && <Chip tone="slate">动画面板仍属于上次运行</Chip>}
            {debugActive && <Chip tone="cyan">调试模式</Chip>}
            {breakpoints.length > 0 && <Chip tone="slate">{breakpoints.length} 个断点</Chip>}
            {markers.length > 0 ? (
              <Chip tone="amber">语法问题 {markers.length}</Chip>
            ) : linting ? (
              <Chip tone="slate">语法检查中…</Chip>
            ) : (
              <Chip tone="green">语法检查通过</Chip>
            )}
            {project.language === 'cpp' && (
              <Chip tone={cxxReady ? 'green' : 'amber'}>{cxxReady ? '真实 C++ 编译器就绪' : '未检测到 g++'}</Chip>
            )}
          </div>
        </div>
        <div className="editor-toolbar__actions">
          {importBackup && (
            <button type="button" className="mini-btn" onClick={restoreImportBackup} title="恢复导入算法/模板前的工程">
              恢复导入前工程
            </button>
          )}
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
                onClick={() => toggleLanguage(language.id)}
              >
                {language.label}
              </button>
            ))}
          </div>
          <button type="button" className={`mini-btn${stdinOpen ? ' is-active' : ''}`} onClick={() => setStdinOpen((open) => !open)}>
            输入数据
          </button>
          {running || compileBusy ? (
            <NeonButton variant="danger" onClick={stop}>
              停止
            </NeonButton>
          ) : (
            <>
              {project.language === 'cpp' && (
                <NeonButton variant="quiet" disabled={!cxxReady || compileBusy} onClick={() => void realCompile()} title="使用真实 g++ 编译并运行，不生成动画">
                  {compileBusy ? '编译中…' : '编译运行'}
                </NeonButton>
              )}
              <NeonButton onClick={() => void run(false)}>运行</NeonButton>
              {nativeExecutionEnabled() && (
                <NeonButton variant="quiet" onClick={() => void runNative()} disabled={running || !cxxReady}>
                  原生快照
                </NeonButton>
              )}
              <NeonButton variant="primary" onClick={() => void run(true)}>
                调试
              </NeonButton>
              {trace && (
                <NeonButton variant="quiet" onClick={() => void run(true)}>
                  重启
                </NeonButton>
              )}
            </>
          )}
        </div>
      </header>

      {showEditorGuide && (
        <section className="editor-guide" aria-label="编辑器入门">
          <div className="editor-guide__head">
            <strong>3 步开始</strong>
            <button type="button" className="mini-btn" onClick={dismissEditorGuide}>
              知道了
            </button>
          </div>
          <ol>
            <li>
              <b>1</b> 左侧写代码，点「运行」看执行轨迹；没有 main 的文件会使用入口文件。
            </li>
            <li>
              <b>2</b> 行号点断点，按 F5 / F10 / F11 单步、继续，右侧看变量和调用栈。
            </li>
            <li>
              <b>3</b> vector&lt;int&gt;/二维 vector 走专用动画；其他复杂 STL/string 标成「真实 g++ · 无动画」，点「编译运行」查看输出。
            </li>
          </ol>
        </section>
      )}

      {project.language === 'cpp' && (
        <div className="editor-lang-note">
          <strong>C++ 子集 + 真实编译器</strong>
          {cxxReady
            ? '语法红线与「编译运行」使用真实 g++（C++17）；动画运行先尝试安全降级，常见的 string/vector/stack/queue/set/map/list 可生成轨迹，复杂 STL/class/template 会明确改用真实编译。'
            : '未检测到 g++：动画运行可用；安装 MinGW-w64 并把 g++ 加入 PATH 后，可用真实编译器做语法检查与「编译运行」。'}
          动画子集支持 <code>bool</code>、<code>new/delete</code>、<code>nullptr</code>、<code>cin/cout</code>、<code>using namespace std</code>、C 风格结构体与指针，以及常见的 <code>string</code> / <code>vector</code> / <code>stack</code> / <code>queue</code> / <code>priority_queue</code> / <code>set</code> / <code>map</code> / <code>list</code> 教学子集；<code>class</code>、<code>template</code>、<code>unordered_set</code>、<code>deque</code> 等会在动画运行时明确提示。
        </div>
      )}

      {stdinOpen && (
        <div className="editor-stdin">
          <div className="editor-stdin__head">
            <span>stdin 输入（scanf / input 读取的内容，运行前提供）</span>
            <span className="mono dim">{stdin.length} 字符</span>
          </div>
          <textarea
            value={stdin}
            spellCheck={false}
            placeholder={'例如：\n5\n10 20 30 40 50'}
            onChange={(event) => setStdin(event.target.value)}
          />
        </div>
      )}

      <div className="editor-body" style={{ ['--editor-split' as string]: String(split) }}>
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
                {renamingId === file.id ? (
                  <input
                    className="rename-input"
                    autoFocus
                    value={renameValue}
                    onChange={(event) => setRenameValue(event.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        commitRename();
                      } else if (event.key === 'Escape') {
                        event.preventDefault();
                        cancelRename();
                      }
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="file-list__main"
                    onClick={() => setActive(file.id)}
                    onDoubleClick={(event) => {
                      event.preventDefault();
                      beginRename(file);
                    }}
                    title="双击重命名"
                  >
                    <span className={`file-badge file-badge--${project.language === 'python' ? 'py' : 'c'}`}>
                      {project.language === 'python' ? 'PY' : project.language === 'cpp' ? 'C++' : 'C'}
                    </span>
                    <span className="file-list__name">{file.path}</span>
                    {file.id === project.entryId && <span className="file-list__entry">入口</span>}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {renameError && <div className="rename-error">{renameError}</div>}
          <div className="editor-filepane__actions">
            <button type="button" className="mini-btn" disabled={activeFile?.id === project.entryId} onClick={() => activeFile && setEntry(activeFile.id)}>
              设为入口
            </button>
            <button type="button" className="mini-btn" onClick={() => activeFile && beginRename(activeFile)}>
              重命名
            </button>
            <button type="button" className="mini-btn" disabled={project.files.length <= 1} onClick={() => activeFile && removeFile(activeFile.id)}>
              删除
            </button>
          </div>
          <div className="editor-filepane__hint dim">
            行号槽点击设置断点；F5 运行/继续，F10 跳过，F11 进入，Shift+F11 跳出，F9 断点。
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
                onDoubleClick={(event) => {
                  event.preventDefault();
                  beginRename(file);
                }}
                title="双击重命名"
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
              breakpoints={activeBreakLines}
              onToggleBreakpoint={toggleBreakpoint}
              markers={markers}
            />
          </div>
          <div className={`editor-console${compileOutput ? ' editor-console--compile' : ''}`}>
            <header>
              <span>{compileOutput ? 'REAL C++ / stdout + stderr' : showFinalOutput ? (trace?.meta.outputTruncated ? 'OUTPUT · 已保留输出（截断）' : trace?.meta.completed !== true ? 'OUTPUT · 已保留输出（未跑完）' : 'OUTPUT · 完整执行') : 'OUTPUT'}</span>
              <div className="editor-console__actions">
                {(compileOutput || displayOutput) && (
                  <button type="button" className="mini-btn" onClick={() => void copyOutput()}>
                    {outputCopied ? '已复制' : '复制输出'}
                  </button>
                )}
                {compileOutput && (
                  <button type="button" className="mini-btn" onClick={() => setCompileOutput(null)}>
                    返回动画输出
                  </button>
                )}
              </div>
            </header>
            {resultMeta && (
              <div className="editor-console__meta" title="这条结果属于哪一次运行：运行方式、runId、输入字符数、轨迹步数">
                {describeRunResult(resultMeta)}
              </div>
            )}
            {error && (
              <div className="editor-console__errorline">
                <span className="editor-console__error">{error}</span>
              </div>
            )}
            <pre>{compileOutput ?? displayOutput ?? (running ? '运行中…' : '// 运行后在这里查看程序输出')}</pre>
          </div>
        </section>

        <Splitter value={split} onChange={setSplit} label="调整编辑器与可视化的宽度" />

        <section className="editor-vizpane" ref={vizRef}>
          <VizToolbar
            zoom={zoom}
            onZoom={setZoom}
            onFit={fitViz}
            panels={specs.map((panel) => ({ id: panel.id, label: panel.label ?? panel.id }))}
            activePanel={activePanel}
            onPanelChange={setActivePanel}
          />
          {operation && (
            <div className={`operation-banner operation-banner--${operation.kind}`}>
              <span className="operation-banner__kind">{operation.kind.toUpperCase()}</span>
              <span>{operation.text}</span>
            </div>
          )}
          {step && <VariableStrip step={step} objects={objects} compact />}
          {trace && <TraceStatus trace={trace} showFinal={showFinalOutput} onToggleFinal={() => setShowFinalOutput((value) => !value)} />}
          {debugActive && (
            <div className="debug-bar">
              <span className="debug-bar__state">
                {player.step ? `${player.step.file}:${player.step.line}` : '未开始'}
              </span>
              <button type="button" className="mini-btn" onClick={continueRun} title="继续（F5）">
                继续
              </button>
              <button type="button" className="mini-btn" onClick={stepOver} title="单步跳过（F10）">
                跳过
              </button>
              <button type="button" className="mini-btn" onClick={stepInto} title="单步进入（F11）">
                进入
              </button>
              <button type="button" className="mini-btn" onClick={stepOut} title="单步跳出（Shift+F11）">
                跳出
              </button>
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
            <>
            <VizCards items={scenes} zoom={zoom} />
            <BindingEvidence
              binding={bindingResult.binding}
              error={bindingResult.error}
              hint={bindingResult.notice}
              title="编辑器入口 · 工程结构绑定"
            />
            <button type="button" className="mini-btn" onClick={saveCurrentBinding} disabled={!bindingResult.binding}>
              {savedBinding ? '重新保存结构配置' : '保存结构配置'}
            </button>
            <BindingForm
              candidates={bindingCandidates(step ?? null, objects)}
              saved={savedBinding}
              defaultN={firstInputNumber(bindingInput)}
              onSave={applyManualBinding}
              onClear={clearManualBinding}
            />
            </>
          ) : (
            <EmptyState
              icon="⟡"
              title={running ? '正在执行并录制轨迹…' : '运行后显示动画'}
              description="左侧编辑代码，右侧展示变量、数组、链表、树、图与调用栈；支持断点、单步与回放。"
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
        <PlayerBar player={player} keyframes={keyframes} onJumpKeyframe={jumpKeyframe} onSeekRaw={player.jumpToRaw} />
      </div>
    </div>
  );
}
