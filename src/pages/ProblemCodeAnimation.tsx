import { useMemo, useState } from 'react';
import type { EngineRequest } from '@shared/engine';
import type { PanelSpec } from '@shared/scene';
import type { Trace } from '@shared/trace';
import { collectPanels, parseDirectives } from '@shared/directives';
import { PlayerView } from '@/player/PlayerView';
import { BindingEvidence } from '@/player/BindingEvidence';
import { graphBindingFromTrace, treeBindingFromTrace, type StructureBinding } from '@shared/binding';
import { inferPanels } from '@/viz/inferPanels';
import type { ProblemSolution } from '@content/problems/types';
import { analyzeCppProject } from '@/editor/cppSupport';

function nextRequestId(): string {
  return `problem-code-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ProblemCodeAnimation({ solution, sampleInput }: { solution: ProblemSolution; sampleInput: string }) {
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [panels, setPanels] = useState<PanelSpec[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [runId, setRunId] = useState('problem-pending');
  const [stepIndex, setStepIndex] = useState(0);

  const generate = async () => {
    setRunning(true);
    setMessage(null);
    setTrace(null);
    try {
      if (!window.codeverse?.runEngine) throw new Error('引擎宿主尚未接入');
      const capability = analyzeCppProject([{ id: 'main.cpp', path: 'main.cpp', source: solution.code }], 'main.cpp');
      if (capability.mode === 'real') {
        setMessage(`这段代码需要真实编译器，动画子集无法等价转换。${capability.reason ?? ''} 请用编辑器里的「编译运行」。`);
        return;
      }
      for (const token of sampleInput.match(/\b\d{16,}\b/g) ?? []) {
        if (!Number.isSafeInteger(Number(token))) {
          setMessage('样例包含超出动画精确范围（2^53）的整数，无法保证动画数值正确；请用编辑器里的「编译运行」。');
          return;
        }
      }
      const reqId = nextRequestId();
      const request: EngineRequest = {
        reqId,
        language: 'cpp',
        files: [{ id: 'main.cpp', path: 'main.cpp', source: solution.code }],
        entry: 'main.cpp',
        stdin: sampleInput.startsWith('（') ? '' : sampleInput,
        limits: { maxTraceSteps: 6000, maxTraceBytes: 16 * 1024 * 1024, maxExecSteps: 200000, timeMs: 6000 },
      };
      const result = await window.codeverse.runEngine(request);
      if (result.error) {
        setMessage(`${result.error.message}${result.error.hint ? `\n${result.error.hint}` : ''}`);
        return;
      }
      const declared = collectPanels(parseDirectives(solution.code));
      setPanels(declared.length > 0 ? declared : inferPanels(result));
      setTrace(result);
      setRunId(reqId);
      setStepIndex(0);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setRunning(false);
    }
  };

  const bindingResult = useMemo<{ binding: StructureBinding | null; error: string | null }>(() => {
    if (!trace) return { binding: null, error: null };
    const treePanel = panels.find((panel) => panel.kind === 'tree');
    if (treePanel) {
      try {
        return {
          binding: treeBindingFromTrace(trace, stepIndex, {
            entry: 'problem',
            runId,
            variable: treePanel.variableName ?? treePanel.id,
            variableBindingId: treePanel.bindingId,
            leftField: treePanel.options.leftField ?? 'left',
            rightField: treePanel.options.rightField ?? 'right',
          }),
          error: null,
        };
      } catch (caught) {
        return { binding: null, error: caught instanceof Error ? caught.message : String(caught) };
      }
    }
    const graphPanel = panels.find((panel) => panel.kind === 'graphMatrix');
    if (!graphPanel) return { binding: null, error: null };
    const n = Number(sampleInput.trim().split(/\s+/)[0]);
    if (!Number.isFinite(n) || n <= 0) return { binding: null, error: null };
    try {
      return {
        binding: graphBindingFromTrace(trace, stepIndex, {
          entry: 'problem',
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
  }, [trace, panels, sampleInput, stepIndex, runId]);

  return (
    <>
      <button
        type="button"
        className="mini-btn"
        onClick={() => {
          setOpen(true);
          if (!trace && !running) void generate();
        }}
      >
        {running ? '生成中…' : '用本题代码生成动画'}
      </button>
      {open && (
        <div className="problem-code-player" role="dialog" aria-modal="true" aria-label="本题代码动画">
          <div className="problem-code-player__head">
            <div>
              <strong>本题代码动画</strong>
              <span className="dim">用参考代码和第一个样例运行；没有专属轨迹时这是最接近本题的动画。</span>
            </div>
            <div className="problem-code-player__actions">
              {trace && <span className="dim">已生成 {trace.steps.length} 步</span>}
              <button type="button" className="mini-btn" onClick={() => setOpen(false)}>关闭</button>
            </div>
          </div>
          {message && (
            <div className="problem-code-player__error">
              <strong>这段代码暂时无法生成动画</strong>
              <p>{message}</p>
              <p className="dim">动画生成支持：C++ 教学子集（基本类型、数组、指针/引用、struct、函数/递归、cin/cout、if/for/while）。STL/string/class/template 只能真实编译运行。</p>
            </div>
          )}
          {trace ? (
            <div className="problem-code-player__body">
              <PlayerView
                trace={trace}
                files={[{ id: 'main.cpp', path: 'main.cpp', source: solution.code }]}
                panels={panels}
                title="本题参考代码"
                subtitle="代码行、变量、数组与调用栈同步；可单步、断点、拖动/全屏调用栈。"
                  onStepChange={setStepIndex}
              />
                <BindingEvidence
                  binding={bindingResult.binding}
                  error={bindingResult.error}
                  title="题库入口 · 本题结构绑定"
                />
            </div>
          ) : (
            !message && (
              <div className="problem-code-player__empty">
                {running ? '正在运行参考代码…' : '点击「用本题代码生成动画」开始'}
              </div>
            )
          )}
        </div>
      )}
    </>
  );
}
