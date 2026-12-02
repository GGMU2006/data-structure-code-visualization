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
import { MarkdownBlock } from '@/components/MarkdownBlock';
import { savedAlgorithmInput } from './algorithmInput';

function requestId(): string {
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AlgorithmPage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const meta = getAlgorithm(id);

  const [trace, setTrace] = useState<Trace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [inputOpen, setInputOpen] = useState(false);
  const [input, setInput] = useState('');
  const [activePreset, setActivePreset] = useState(0);
  const [lastRunInput, setLastRunInput] = useState<string | null>(null);

  const defaultInput = useMemo(() => {
    if (!meta) return '';
    const presetIndex = meta.input?.defaultIndex ?? 0;
    return savedAlgorithmInput(meta.id, meta.input?.presets[presetIndex]?.text ?? '');
  }, [meta?.id]);
  const reqRef = useRef<string | null>(null);

  useEffect(() => {
    if (!meta) return;
    const presetIndex = meta.input?.presets.findIndex((preset) => preset.text === defaultInput) ?? -1;
    setActivePreset(presetIndex);
    setInput(defaultInput);
  }, [meta?.id, defaultInput]);

  const updateInput = useCallback(
    (value: string) => {
      setInput(value);
      if (!meta) return;
      try {
        localStorage.setItem(`codeverse:algo-input:${meta.id}`, value);
      } catch {
        // 隐私模式写入失败不影响使用
      }
    },
    [meta],
  );

  const run = useCallback(
    async (stdin: string) => {
      if (!meta) return;
      const reqId = requestId();
      reqRef.current = reqId;
      setRunning(true);
      setError(null);
      try {
        if (!window.codeverse?.runEngine) {
          throw new Error('引擎宿主尚未接入：请等待下一阶段构建');
        }
        const request: EngineRequest = {
          reqId,
          language: 'cpp',
          files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
          entry: meta.entry,
          stdin,
          limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 6000 },
        };
        const result = await window.codeverse.runEngine(request);
        if (reqRef.current === reqId) {
          setTrace(result);
          setLastRunInput(stdin);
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
  }, [meta?.id, defaultInput, run]);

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
  const preset = meta.input?.presets[activePreset];
  const defaultPreset = meta.input?.presets[meta.input.defaultIndex ?? 0];
  const showingDefaultAnswer =
    input.trim() === (defaultPreset?.text ?? '').trim() || (activePreset === (meta.input?.defaultIndex ?? 0) && input === preset?.text);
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
          <NeonButton onClick={() => navigate({ name: 'editor', algo: meta.id })}>在编辑器打开</NeonButton>
          <NeonButton onClick={() => setInputOpen((open) => !open)}>
            {inputOpen ? '收起输入' : '修改输入'}
          </NeonButton>
          <NeonButton variant="quiet" onClick={() => navigate({ name: 'catalog', category: meta.category })}>
            返回{category?.name ?? '分类'}
          </NeonButton>
        </div>
      </header>

      {inputOpen && meta.input && (
        <Panel
          title="输入数据"
          subtitle={meta.input.label}
          actions={
            <div className="preset-row">
              {meta.input.presets.map((item, index) => (
                <button
                  key={item.name}
                  type="button"
                  className={`preset-chip${index === activePreset ? ' is-active' : ''}`}
                  onClick={() => {
                    setActivePreset(index);
                    updateInput(item.text);
                  }}
                >
                  {item.name}
                </button>
              ))}
            </div>
          }
        >
          <textarea
            className="input-area"
            value={input}
            spellCheck={false}
            rows={Math.min(10, Math.max(3, input.split('\n').length + 1))}
            onChange={(event) => updateInput(event.target.value)}
          />
          <div className="input-foot">
            <span className="dim">修改后点击右上角「重新运行」生成新的动画</span>
            <NeonButton onClick={() => void run(input)} disabled={running}>
              用当前输入运行
            </NeonButton>
          </div>
        </Panel>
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
            {input && <pre className="algo-intro__input">{input}</pre>}
            <p className="dim">期望输出{showingDefaultAnswer ? '（默认样例）' : ''}</p>
            {showingDefaultAnswer ? (
              <pre className="algo-intro__input">{meta.expectedOutput}</pre>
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
            trace={trace}
            files={Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }))}
            panels={panels}
            title={lastRunInput ? `动画输入：${lastRunInput.split('\n')[0]?.slice(0, 48)}` : undefined}
            subtitle={meta.subtitle}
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
