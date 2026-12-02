import { useEffect, useMemo, useState } from 'react';
import type { PanelSpec } from '@shared/scene';
import type { Trace } from '@shared/trace';
import { collectPanels, parseDirectives } from '@shared/directives';
import { useRouter } from '@/app/router';
import { CONCEPTS, CONCEPT_MAP } from '@content/concepts/index';
import { sceneFor } from '@content/concepts/scenes';
import { ConceptStage } from '@/concepts/ConceptStage';
import { getAlgorithm } from '@content/catalog/registry';
import { problemsForAlgorithm } from '@content/problems/links';
import { PlayerView } from '@/player/PlayerView';
import { inferPanels } from '@/viz/inferPanels';
import { Chip, EmptyState, NeonButton, PageHeader, Panel } from '@/components/ui';

export function ConceptsPage() {
  const { navigate } = useRouter();
  return (
    <div className="page">
      <PageHeader
        kicker="KNOWLEDGE / 知识点"
        title="知识点动画"
        description="先理解概念，再看动画：没有代码、没有语法细节，只有数据结构与算法的关键动作。适合课前预习和考前一页页过。"
        actions={
          <NeonButton variant="primary" onClick={() => navigate({ name: 'knowledge' })}>
            打开知识图谱
          </NeonButton>
        }
      />

      <div className="concept-grid">
        {CONCEPTS.map((topic, index) => {
          const meta = getAlgorithm(topic.algorithmId);
          const scene = sceneFor(topic.id);
          return (
            <button key={topic.id} type="button" className="concept-card" onClick={() => navigate({ name: 'concept', id: topic.id })}>
              <span className="concept-card__index mono">{String(index + 1).padStart(2, '0')}</span>
              <span className="concept-card__body">
                <strong>{topic.title}</strong>
                <span className="concept-card__summary">{topic.summary}</span>
                <span className="concept-card__meta">
                  <Chip tone="slate">{topic.points.length} 个要点</Chip>
                  {scene && <Chip tone="violet">{scene.frames.length} 帧图解</Chip>}
                  {meta && <Chip tone="cyan">关联：{meta.title}</Chip>}
                </span>
              </span>
              <span className="concept-card__arrow" aria-hidden>
                →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ConceptPage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const topic = CONCEPT_MAP.get(id);
  const meta = topic ? getAlgorithm(topic.algorithmId) : undefined;
  const scene = sceneFor(id);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [panels, setPanels] = useState<PanelSpec[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const index = CONCEPTS.findIndex((item) => item.id === id);
  const prev = CONCEPTS[index - 1];
  const next = CONCEPTS[index + 1];

  useEffect(() => {
    if (!meta || scene) return;
    let cancelled = false;
    const reqId = `concept-${Date.now().toString(36)}`;
    setRunning(true);
    setError(null);
    const presetIndex = meta.input?.defaultIndex ?? 0;
    const stdin = meta.input?.presets[presetIndex]?.text ?? '';
    void window.codeverse
      ?.runEngine({
        reqId,
        language: 'cpp',
        files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
        entry: meta.entry,
        stdin,
        limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 6000 },
      })
      .then((result) => {
        if (cancelled) return;
        setTrace(result);
        const declared = collectPanels(parseDirectives(meta.files[meta.entry] ?? ''));
        setPanels(declared.length > 0 ? declared : inferPanels(result));
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : String(caught));
      })
      .finally(() => {
        if (!cancelled) setRunning(false);
      });
    return () => {
      cancelled = true;
    };
  }, [meta?.id, scene]);

  const related = useMemo(() => (meta ? problemsForAlgorithm(meta) : []), [meta]);

  if (!topic) {
    return (
      <div className="page">
        <EmptyState title="没有这个知识点" action={<NeonButton onClick={() => navigate({ name: 'concepts' })}>返回知识点</NeonButton>} />
      </div>
    );
  }

  return (
    <div className="page page--concept">
      <header className="concept-header">
        <div>
          <div className="kicker">KNOWLEDGE / {topic.category.toUpperCase()}</div>
          <h1 className="page-title">{topic.title}</h1>
          <p className="page-desc">{topic.summary}</p>
          <div className="chip-row">
            {meta && <Chip tone="cyan">{meta.title}</Chip>}
            <Chip tone={scene ? 'violet' : 'slate'}>{scene ? '独立图解分镜 · 无代码' : '无代码 · 只看动画'}</Chip>
          </div>
        </div>
        <div className="concept-header__actions">
          {meta && (
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'algorithm', id: meta.id })}>
              看完整代码
            </NeonButton>
          )}
          <NeonButton onClick={() => navigate({ name: 'concepts' })}>返回知识点</NeonButton>
        </div>
      </header>

      <div className="concept-points-grid">
        <Panel title="这个概念在讲什么" subtitle="先读要点，再看下面的动画">
          <ul className="concept-points">
            {topic.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </Panel>
        <Panel title="动画看什么" subtitle="带着问题看，比单纯播放更有效">
          <ul className="concept-watch">
            {topic.watch.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {related.length > 0 && (
            <div className="concept-problems">
              <span className="dim">对应例题：</span>
              {related.slice(0, 4).map((problem) => (
                <button
                  key={problem.id}
                  type="button"
                  className="link-chip"
                  onClick={() => navigate({ name: 'problems', focus: problem.id })}
                >
                  {problem.title}
                </button>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {error && (
        <div className="player__error">
          <strong>动画加载失败</strong>
          <p>{error}</p>
        </div>
      )}

      {scene ? (
        <div className="concept-stage">
          <ConceptStage scene={scene} />
        </div>
      ) : trace ? (
        <div className="concept-stage">
          <PlayerView
            trace={trace}
            files={Object.entries(meta?.files ?? {}).map(([path, source]) => ({ id: path, path, source }))}
            panels={panels}
            visualOnly
          />
        </div>
      ) : (
        <div className="viz-placeholder">
          <span className="viz-placeholder__ring" aria-hidden />
          <strong>{running ? '正在生成动画…' : '等待动画'}</strong>
          <p>知识点模式不显示代码，只保留数据结构动画与讲解</p>
        </div>
      )}

      <div className="concept-pager">
        <button type="button" className="mini-btn" disabled={!prev} onClick={() => prev && navigate({ name: 'concept', id: prev.id })}>
          ← {prev?.title ?? '已经是第一个'}
        </button>
        <button type="button" className="mini-btn" disabled={!next} onClick={() => next && navigate({ name: 'concept', id: next.id })}>
          {next?.title ?? '已经是最后一个'} →
        </button>
      </div>
    </div>
  );
}
