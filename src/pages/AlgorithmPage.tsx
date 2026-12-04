import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from '@/app/router';
import { CATEGORY_MAP } from '@content/catalog/categories';
import { getAlgorithm } from '@content/catalog/registry';
import { problemsForAlgorithm } from '@content/problems/links';
import { PLATFORM_NAMES } from '@content/problems/types';
import { collectPanels, parseDirectives } from '@shared/directives';
import type { Trace } from '@shared/trace';
import type { EngineRequest } from '@shared/engine';
import { Chip, EmptyState, NeonButton, Panel } from '@/components/ui';
import { PlayerView } from '@/player/PlayerView';
import { BindingEvidence } from '@/player/BindingEvidence';
import { graphBindingFromTrace, treeBindingFromTrace, type StructureBinding } from '@shared/binding';
import { MarkdownBlock } from '@/components/MarkdownBlock';
import { analyzeCppProject } from '@/editor/cppSupport';
import { buildVariantUrl, normalizeVariantId } from './algorithmVariant';
import { savedAlgorithmInput } from './algorithmInput';

function requestId(): string {
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AlgorithmPage({
  id,
  variant,
  sampleInput,
  sampleOutput,
  sampleLabel,
}: {
  id: string;
  variant?: string;
  sampleInput?: string;
  sampleOutput?: string;
  sampleLabel?: string;
}) {
  const { navigate } = useRouter();
  const baseMeta = getAlgorithm(id);
  const initialVariant = normalizeVariantId(
    variant ?? new URLSearchParams(window.location.search).get('variant'),
    baseMeta?.variants,
  );
  const [variantId, setVariantId] = useState(initialVariant);
  const activeVariant = baseMeta?.variants?.find((variant) => variant.id === variantId);
  const meta = useMemo(() => {
    if (!baseMeta) return undefined;
    if (!activeVariant) return baseMeta;
    return {
      ...baseMeta,
      files: activeVariant.files,
      entry: activeVariant.entry,
      input: activeVariant.input ?? baseMeta.input,
      expectedOutput: activeVariant.expectedOutput ?? baseMeta.expectedOutput,
      variants: baseMeta.variants,
    };
  }, [baseMeta, activeVariant]);
  const metaKey = `${id}:${activeVariant?.id ?? 'base'}`;
  const metaKeyRef = useRef(metaKey);
  metaKeyRef.current = metaKey;
  const sampleActive = sampleInput !== undefined;

  const [trace, setTrace] = useState<Trace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [input, setInput] = useState('');
  const [lastRunInput, setLastRunInput] = useState<string | null>(null);
  const [runId, setRunId] = useState('course-pending');
  const [stepIndex, setStepIndex] = useState(0);

  const defaultInput = useMemo(() => {
    if (!meta) return '';
    if (sampleInput !== undefined) return sampleInput;
    const presetIndex = meta.input?.defaultIndex ?? 0;
    return savedAlgorithmInput(meta.id, meta.input?.presets[presetIndex]?.text ?? '');
  }, [metaKey, sampleInput]);
  const reqRef = useRef<string | null>(null);

  const selectVariant = useCallback(
    (next: string, push = true) => {
      if (next === (activeVariant?.id ?? 'base')) return;
      setVariantId(next);
      setTrace(null);
      setLastRunInput(null);
      setError(null);
      const params = new URLSearchParams(window.location.search);
      if (next === 'base') params.delete('variant');
      else params.set('variant', next);
      const search = params.toString();
      const url = buildVariantUrl(window.location.pathname, `?${search}`, next);
      if (push) window.history.pushState(null, '', url);
      else window.history.replaceState(null, '', url);
    },
    [activeVariant?.id],
  );

  useEffect(() => {
    const onPopState = () => {
      const next = new URLSearchParams(window.location.search).get('variant') ?? 'base';
      setVariantId(next);
      setTrace(null);
      setLastRunInput(null);
      setError(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const urlVariant = new URLSearchParams(window.location.search).get('variant');
    if (urlVariant && !baseMeta?.variants?.some((item) => item.id === urlVariant)) {
      window.history.replaceState(null, '', buildVariantUrl(window.location.pathname, window.location.search, 'base'));
    }
  }, [baseMeta]);

  useEffect(() => {
    if (variantId !== 'base' && baseMeta && !baseMeta.variants?.some((item) => item.id === variantId)) {
      setVariantId('base');
      window.history.replaceState(null, '', buildVariantUrl(window.location.pathname, window.location.search, 'base'));
    }
  }, [baseMeta, variantId]);

  useEffect(() => {
    if (!meta) return;
    setInput(defaultInput);
    setTrace(null);
  }, [metaKey, defaultInput]);

  const run = useCallback(
    async (stdin: string) => {
      if (!meta) return;
      const reqId = requestId();
      reqRef.current = reqId;
      const runKey = metaKeyRef.current;
      setRunning(true);
      setError(null);
      try {
        if (!window.codeverse?.runEngine) {
          throw new Error('引擎宿主尚未接入：请等待下一阶段构建');
        }
        const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
        const capability = analyzeCppProject(files, meta.entry);
        if (capability.entryKind === 'mixed') {
          setError(capability.reason ?? '这段算法代码混合使用了新 vector 与旧 STL，当前页面不提供动画执行。');
          return;
        }
        const request: EngineRequest = {
          reqId,
          language: 'cpp',
          files,
          entry: meta.entry,
          stdin,
          limits: { maxTraceSteps: 6000, maxTraceBytes: 16 * 1024 * 1024, maxExecSteps: 200000, timeMs: 6000 },
        };
        const result = await window.codeverse.runEngine(request);
        if (reqRef.current === reqId && metaKeyRef.current === runKey) {
          setTrace(result);
          setLastRunInput(stdin);
          setRunId(reqId);
          setStepIndex(0);
        }
      } catch (caught) {
        if (reqRef.current === reqId) setError(caught instanceof Error ? caught.message : String(caught));
      } finally {
        if (reqRef.current === reqId) setRunning(false);
      }
    },
    [meta],
  );

  useEffect(() => {
    if (!meta) return;
    void run(defaultInput);
  }, [metaKey, defaultInput, run]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('section') !== 'beginner') return;
    const timer = window.setTimeout(() => {
      document.getElementById('beginner-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [meta?.id, trace]);

  const panels = useMemo(() => {
    if (!meta) return [];
    const directives = parseDirectives(meta.files[meta.entry] ?? '');
    return collectPanels(directives);
  }, [meta]);

  const bindingResult = useMemo<{ binding: StructureBinding | null; error: string | null }>(() => {
    if (!trace || !meta?.binding) return { binding: null, error: null };
    const config = meta.binding;
    try {
      if (config.kind === 'graph') {
        const graphN = Number((lastRunInput ?? '').trim().split(/\s+/)[0]);
        return {
          binding: graphBindingFromTrace(trace, stepIndex, {
            entry: 'course',
            runId,
            variable: config.variable,
            representation: config.representation,
            n: config.nFrom === 'input-first' && Number.isFinite(graphN) && graphN > 0 ? graphN : undefined,
            directed: config.directed ?? false,
            noEdge: config.noEdge ?? 0,
            selfLoops: config.selfLoops ?? false,
            uField: config.uField,
            vField: config.vField,
            wField: config.wField,
          }),
          error: null,
        };
      }
      return {
        binding: treeBindingFromTrace(trace, stepIndex, {
          entry: 'course',
          runId,
          variable: config.variable,
          leftField: config.leftField,
          rightField: config.rightField,
        }),
        error: null,
      };
    } catch (caught) {
      return { binding: null, error: caught instanceof Error ? caught.message : String(caught) };
    }
  }, [trace, meta, stepIndex, runId, lastRunInput]);

  if (!meta) {
    return (
      <div className="page">
        <EmptyState
          title="这个算法还没有就绪"
          description="内容仍在注入中，或者链接已经失效。"
          action={<NeonButton onClick={() => navigate({ name: 'catalog' })}>返回算法库</NeonButton>}
        />
      </div>
    );
  }

  const category = CATEGORY_MAP.get(meta.category);
  const problems = problemsForAlgorithm(meta);
  const defaultPreset = meta.input?.presets[meta.input.defaultIndex ?? 0];
  const showingDefaultAnswer = !sampleActive && input.trim() === (defaultPreset?.text ?? '').trim();
  const showingSampleAnswer = sampleActive && input.trim() === sampleInput.trim();
  const sampleOutputText = sampleOutput ?? meta?.expectedOutput ?? '';
  const traceIsStale = Boolean(trace && lastRunInput !== null && input !== lastRunInput);

  return (
    <div className="page page--algorithm-detail">
      <header className="algo-header">
        <div>
          <div className="kicker">
            {category?.en ?? 'ALGORITHM'} / {category?.name ?? ''}
          </div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-desc">{meta.subtitle}</p>
          <div className="algo-header__tags">
            {meta.tags.map((tag) => (
              <Chip key={tag} tone="cyan">
                {tag}
              </Chip>
            ))}
            {meta.complexity.stable !== undefined && (
              <Chip tone={meta.complexity.stable ? 'green' : 'rose'}>
                {meta.complexity.stable ? '稳定排序' : '不稳定'}
              </Chip>
            )}
            <Chip tone="slate">
              {meta.complexity.time} · {meta.complexity.space}
            </Chip>
          </div>
        </div>
        <div className="algo-header__actions">
          <NeonButton variant="primary" onClick={() => void run(input)} disabled={running}>
            {running ? '运行中…' : trace ? '重新运行' : '运行'}
          </NeonButton>
          <NeonButton
            onClick={() => {
              try {
                if (!sampleActive || input !== sampleInput) {
                  localStorage.setItem(`codeverse:algo-input:${meta.id}`, input);
                }
              } catch {
                // 隐私模式仍可跳转
              }
              navigate({ name: 'editor', algo: meta.id, variant: activeVariant?.id, sampleInput: sampleActive ? input : undefined });
            }}
          >
            去编辑器改输入
          </NeonButton>
          <NeonButton variant="quiet" onClick={() => navigate({ name: 'catalog', category: meta.category })}>
            返回{category?.name ?? '分类'}
          </NeonButton>
        </div>
      </header>

      {meta.variants && meta.variants.length > 0 && (
        <div className="algo-variant-switch" role="group" aria-label="代码写法">
          <span className="algo-variant-switch__label">代码写法</span>
          <button
            type="button"
            className={`algo-variant-switch__item${activeVariant ? '' : ' is-active'}`}
            aria-pressed={!activeVariant}
            onClick={() => selectVariant('base')}
          >
            数组版
          </button>
          {meta.variants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              className={`algo-variant-switch__item${activeVariant?.id === variant.id ? ' is-active' : ''}`}
              aria-pressed={activeVariant?.id === variant.id}
              onClick={() => selectVariant(variant.id)}
            >
              {variant.label}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="player__error">
          <strong>无法生成动画</strong>
          <p>{error}</p>
        </div>
      )}

      <Panel
        title="开始之前：这个算法在做什么"
        subtitle="先看问题与输入输出，再看代码和动画"
        className="algo-intro"
        actions={
          meta.beginner ? (
            <NeonButton
              variant="quiet"
              onClick={() => document.getElementById('beginner-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              看完整小白思路
            </NeonButton>
          ) : undefined
        }
      >
        <div className="algo-intro__grid">
          <div>
            <h4>解决什么问题</h4>
            <p>{meta.subtitle}</p>
            <p className="dim">{category?.description}</p>
          </div>
          <div>
            <h4>输入 / 输出</h4>
            <p className="dim">{meta.input?.label ?? '该算法不需要额外输入'}</p>
            {sampleActive && (
              <p className="algo-sample-note">
                本次使用例题数据{sampleLabel ? `「${sampleLabel}」` : ''}；你的历史输入不会被覆盖。
              </p>
            )}
            {input && <pre className="algo-intro__input">{input}</pre>}
            <p className="dim">
              期望输出{showingSampleAnswer ? '（例题样例）' : showingDefaultAnswer ? '（默认样例）' : ''}
            </p>
            {showingSampleAnswer || showingDefaultAnswer ? (
              <pre className="algo-intro__input">{showingSampleAnswer ? sampleOutputText : meta.expectedOutput}</pre>
            ) : (
              <p className="dim">当前不是默认样例，没有固定标准答案；请以本次运行输出为准。</p>
            )}
          </div>
          <div>
            <h4>动画怎么看</h4>
            <p>左侧代码逐行高亮，右侧面板同步展示数据变化；时间轴上的菱形是关键帧，可点击跳转。</p>
            <p className="mono dim">
              {meta.sections.map((section) => section.title).slice(0, 4).join(' · ') || '数组 / 表格 / 调用栈'}
            </p>
          </div>
        </div>
      </Panel>

      {trace && traceIsStale && (
        <div className="algo-stale">
          <span>输入已修改，当前动画仍是上一次运行的输入；重新运行后才会更新。</span>
          <NeonButton variant="quiet" onClick={() => void run(input)} disabled={running}>
            用当前输入重新运行
          </NeonButton>
        </div>
      )}

      {trace ? (
        <div className="player-embed">
          <PlayerView
            key={metaKey}
            trace={trace}
            files={Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }))}
            panels={panels}
            title={lastRunInput ? `动画输入：${lastRunInput.split('\n')[0]?.slice(0, 48)}` : undefined}
            subtitle={meta.subtitle}
            onStepChange={setStepIndex}
          />
            <BindingEvidence
              binding={bindingResult.binding}
              error={bindingResult.error}
              title="课程入口 · 结构绑定"
            />
        </div>
      ) : (
        <div className="viz-placeholder">
          <span className="viz-placeholder__ring" aria-hidden />
          <strong>{running ? '正在录制执行轨迹…' : '等待运行动画'}</strong>
          <p>真实执行 C 代码，逐语句生成数据结构动画</p>
        </div>
      )}

      <div className="algo-info-grid">
        <Panel title="复杂度">
          <dl className="kv">
            <div>
              <dt>时间复杂度</dt>
              <dd>{meta.complexity.time}</dd>
            </div>
            <div>
              <dt>空间复杂度</dt>
              <dd>{meta.complexity.space}</dd>
            </div>
            <div>
              <dt>分类</dt>
              <dd>{category?.name}</dd>
            </div>
          </dl>
        </Panel>

        {problems.length > 0 && (
          <Panel title="相关 OJ 题目">
            <div className="problem-links">
              {problems.map((problem) => (
                <button
                  key={problem.id}
                  type="button"
                  className="problem-link"
                  onClick={() => navigate({ name: 'problems', focus: problem.id })}
                >
                  <span>{problem.title}</span>
                  <span className="problem-link__meta">{PLATFORM_NAMES[problem.platform]}</span>
                </button>
              ))}
            </div>
          </Panel>
        )}
      </div>

      {meta.beginner && (
        <div id="beginner-section">
          <Panel
            title={
              <span>
                小白也能懂的思路 <span className="beginner-tag">BEGINNER</span>
              </span>
            }
            subtitle="从生活类比到手动推演，零基础也能跟下来"
            className="beginner-panel"
          >
            {(meta.category === 'dp' || meta.category === 'greedy') && (
              <div className="chip-row theory-chips">
                {meta.category === 'dp'
                  ? ['最优子结构', '重叠子问题', '状态定义', '转移方程'].map((item) => (
                      <Chip key={item} tone="violet">
                        {item}
                      </Chip>
                    ))
                  : ['最优子结构', '贪心选择性质', '交换论证', '反例'].map((item) => (
                      <Chip key={item} tone="amber">
                        {item}
                      </Chip>
                    ))}
              </div>
            )}
            <MarkdownBlock markdown={meta.beginner} />
          </Panel>
        </div>
      )}

      {meta.sections.length > 0 && (
        <div className="algo-sections">
          {meta.sections.map((section) => (
            <Panel key={section.title} title={section.title}>
              <p className="prose">{section.body}</p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
