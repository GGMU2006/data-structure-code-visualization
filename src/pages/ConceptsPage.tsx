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
import { analyzeCppProject } from '@/editor/cppSupport';
import { Chip, EmptyState, NeonButton, PageHeader, Panel } from '@/components/ui';

const EXAMPLE_TEXT: Record<string, string> = {
  'array-address': '例子：int A[1000]，基址 base=1000，每个 int 占 4 字节 → A[3] 的地址 = 1000 + 3×4 = 1012。',
  'linked-list': '例子：head → 10 → 20 → 30；在 20 后面插入 25，只需改 20.next 和 25.next 两根指针。',
  stack: '例子：依次 push 10、20、30、40，再 pop 一次 → 弹出的 40 是最后进来的，栈顶变成 30。',
  queue: '例子：front 指向 10，依次入队 20、30；出队一次取走 10，front 后移到 20。',
  'tree-traversal': '例子：同一棵 A(B(D,E),C(F))，前序 A B D E C F，中序 D B E A F C，后序 D E B F C A。',
  bst: '例子：依次插入 50、30、70、40；查找 40 走 50→30→40，只比较 3 次。',
  hash: '例子：表长 8，h(17)=1、h(25)=1；两个关键字冲突，用拉链把 25 挂在 17 后面。',
  'binary-search': '例子：有序数组 [1,3,5,7,9,11,13,15] 中找 11：mid 从 7 开始，区间 9..15，两步命中。',
  sorting: '例子：[5,2,9,1,7] 做一趟选择排序 → [1,2,9,5,7]；前两个位置已确定。',
  'string-match': '例子：主串 ababcabcacbab 中找 ababc；失配时 j 按 next 回退，i 不回头。',
  'graph-traversal': '例子：从 A 出发，BFS 按层得到 A B C D E；DFS 则一条路走到 D 再回退。',
  'shortest-path': '例子：S→C=3，C→A=4，A→B=2；先确定 C(3)，再松弛 A=7、B=9。',
  mst: '例子：4 个顶点取 3 条边，Prim 从 A 出发，每次选跨割最小边，总权 14。',
  'topological-sort': '例子：A→C、B→C、C→D；入度 A0 B0 C2 D1，先输出 A、B，再输出 C、D。',
  dp: '例子：爬楼梯 f(1)=1、f(2)=2，f(n)=f(n-1)+f(n-2) → f(5)=8；递归树里 f(3) 重复出现。',
  greedy: '例子：面值 1、3、4 凑 6；贪心 4+1+1=3 张，最优 3+3=2 张 → 贪心失效。',
  backtracking: '例子：4 皇后逐行放 Q，冲突就撤销；决策树上一层试 4 个位置，剪枝后只剩少量分支。',
};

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
    const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
    const capability = analyzeCppProject(files, meta.entry);
    if (capability.entryKind === 'mixed') {
      setError(capability.reason ?? '这段讲义代码混合使用了新 vector 与旧 STL，当前页面不提供动画执行。');
      setRunning(false);
      return;
    }
    void window.codeverse
      ?.runEngine({
        reqId,
        language: 'cpp',
        files,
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

      <div className="concept-example">
        <span className="mono">EXAMPLE</span>
        {EXAMPLE_TEXT[topic.id] ?? '跟着下面的分镜，一步一步看状态怎么变。'}
      </div>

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
