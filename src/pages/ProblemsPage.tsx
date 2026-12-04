import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from '@/app/router';
import { PROBLEMS } from '@content/problems/index';
import { algorithmsForProblem, problemDifficultyLabel } from '@content/problems/links';
import { PLATFORM_NAMES, type Platform } from '@content/problems/types';
import { getAlgorithm } from '@content/catalog/registry';
import { sceneFor } from '@content/concepts/scenes';
import { CONCEPTS } from '@content/concepts/index';
import { useLearning } from '@/state/learning';
import { useStickyState } from '@/hooks/useStickyState';
import { Chip, EmptyState, NeonButton, PageHeader, Panel, SearchInput } from '@/components/ui';
import { MarkdownBlock } from '@/components/MarkdownBlock';
import { ProblemSolutionView } from './ProblemSolutionView';

const THINKING_MODULES = import.meta.glob<{ PROBLEM_THINKING?: Record<string, string> }>(
  '../../content/problems/thinking.ts',
  { eager: true },
);
const THINKING = Object.values(THINKING_MODULES)[0]?.PROBLEM_THINKING ?? {};

const PLATFORMS: Array<{ key: Platform | 'all'; label: string }> = [
  { key: 'all', label: '全部平台' },
  { key: 'leetcode', label: 'LeetCode' },
  { key: 'luogu', label: '洛谷' },
  { key: 'nowcoder', label: '牛客' },
  { key: 'ecnu', label: 'ECNU OJ' },
];

/** 没有专属算法动画的题，至少给一个可播放的知识点图解。 */
const CONCEPT_BY_TAG: Array<{ test: RegExp; id: string }> = [
  { test: /链表/, id: 'linked-list' },
  { test: /栈/, id: 'stack' },
  { test: /队列/, id: 'queue' },
  { test: /树|二叉树/, id: 'tree-traversal' },
  { test: /图|最短路|生成树/, id: 'graph-traversal' },
  { test: /字符串|字符|喜串|括号/, id: 'string-match' },
  { test: /集合|并查集/, id: 'union-find' },
  { test: /排序|比较器/, id: 'sorting' },
  { test: /查找|二分/, id: 'binary-search' },
  { test: /动态规划|背包|递推|LIS/, id: 'dp' },
  { test: /贪心|区间覆盖|折扣|主色调/, id: 'greedy' },
  { test: /回溯|皇后|排列|子集/, id: 'backtracking' },
  { test: /数组|矩阵/, id: 'array-address' },
  { test: /C\+\+ 基础|模拟|输入输出|表达式|递归/, id: 'prog-control' },
];

function conceptTitle(id: string): string {
  const extra: Record<string, string> = {
    'prog-control': '程序控制流',
    'union-find': '并查集',
  };
  return CONCEPTS.find((concept) => concept.id === id)?.title ?? extra[id] ?? id;
}

function conceptsForProblem(problem: (typeof PROBLEMS)[number]): string[] {
  const ids: string[] = [];
  for (const tag of problem.tags) {
    const rule = CONCEPT_BY_TAG.find((item) => item.test.test(tag));
    if (rule && sceneFor(rule.id) && !ids.includes(rule.id)) ids.push(rule.id);
  }
  if (ids.length === 0 && sceneFor('prog-control')) ids.push('prog-control');
  return ids;
}

const DIFFICULTIES: Array<{ key: 'all' | 1 | 2 | 3; label: string }> = [
  { key: 'all', label: '全部难度' },
  { key: 1, label: '简单' },
  { key: 2, label: '中等' },
  { key: 3, label: '困难' },
];

const STATUSES: Array<{ key: 'all' | 'mastered' | 'unmastered'; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: 'mastered', label: '已掌握' },
  { key: 'unmastered', label: '未掌握' },
];

const TAG_OPTIONS = ['动态规划', '贪心', '回溯', '进阶', '图论', '树', '排序', '查找', '链表', '字符串'];

const isPlatform = (value: unknown): value is Platform | 'all' =>
  value === 'all' || value === 'leetcode' || value === 'luogu' || value === 'nowcoder' || value === 'ecnu';
const isDifficulty = (value: unknown): value is 'all' | 1 | 2 | 3 => value === 'all' || value === 1 || value === 2 || value === 3;
const isStatus = (value: unknown): value is 'all' | 'mastered' | 'unmastered' =>
  value === 'all' || value === 'mastered' || value === 'unmastered';
const isString = (value: unknown): value is string => typeof value === 'string';

export function ProblemsPage({ focus, tag: routeTag }: { focus?: string; tag?: string }) {
  const { navigate } = useRouter();
  const mastered = useLearning((state) => state.mastered);
  const toggleMastered = useLearning((state) => state.toggleMastered);

  const [platform, setPlatform] = useStickyState<Platform | 'all'>('codeverse:problems:platform', 'all', isPlatform);
  const [tag, setTag] = useStickyState('codeverse:problems:tag', '', isString);
  const [difficulty, setDifficulty] = useStickyState<'all' | 1 | 2 | 3>('codeverse:problems:difficulty', 'all', isDifficulty);
  const [status, setStatus] = useStickyState<'all' | 'mastered' | 'unmastered'>('codeverse:problems:status', 'all', isStatus);
  const [query, setQuery] = useStickyState('codeverse:problems:query', '', isString);
  const [openId, setOpenId] = useState<string | null>(focus ?? null);

  useEffect(() => {
    if (focus) setOpenId(focus);
  }, [focus]);

  useEffect(() => {
    if (routeTag) setTag(routeTag);
  }, [routeTag, setTag]);

  const closeDrawer = () => {
    setOpenId(null);
    if (focus) navigate({ name: 'problems', tag: routeTag || tag || undefined });
  };

  const masteredCount = useMemo(
    () => PROBLEMS.filter((problem) => mastered[problem.id]).length,
    [mastered],
  );

  const list = useMemo(() => {
    const text = query.trim().toLowerCase();
    return PROBLEMS.filter((problem) => {
      if (platform !== 'all' && problem.platform !== platform) return false;
      if (difficulty !== 'all' && problem.difficulty !== difficulty) return false;
      if (status === 'mastered' && !mastered[problem.id]) return false;
      if (status === 'unmastered' && mastered[problem.id]) return false;
      if (tag && !problem.tags.includes(tag)) return false;
      if (text && !`${problem.title} ${problem.pid} ${problem.summary} ${problem.tags.join(' ')}`.toLowerCase().includes(text)) {
        return false;
      }
      return true;
    });
  }, [platform, difficulty, status, mastered, tag, query]);

  const openProblem = openId ? PROBLEMS.find((problem) => problem.id === openId) : undefined;
  const openConcepts = openProblem ? conceptsForProblem(openProblem) : [];
  const openAlgorithms = openProblem ? algorithmsForProblem(openProblem) : [];
  const animationTarget = openAlgorithms[0]
    ? { kind: 'algorithm' as const, id: openAlgorithms[0] }
    : openConcepts[0]
      ? { kind: 'concept' as const, id: openConcepts[0] }
      : undefined;
  const openProblemAnimation = () => {
    if (!animationTarget) return;
    setOpenId(null);
    navigate(
      animationTarget.kind === 'algorithm'
        ? { name: 'algorithm', id: animationTarget.id }
        : { name: 'concept', id: animationTarget.id },
    );
  };

  useEffect(() => {
    if (!openProblem) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [openProblem]);

  return (
    <div className="page">
      <PageHeader
        kicker="OJ BOARD / 题目看板"
        title="OJ 题库"
        description="每条动态规划 / 贪心 / 回溯动画都绑定经典原题；原题样例与动画输入可能格式不同时，会单独给出经适配的动画输入。只保存原创摘要、样例与外链，题面版权归各平台所有。"
        actions={
          <>
            <Chip tone="green">
              已掌握 {masteredCount} / {PROBLEMS.length}
            </Chip>
            <NeonButton onClick={() => navigate({ name: 'catalog', category: 'dp' })}>动态规划动画</NeonButton>
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'catalog', category: 'greedy' })}>
              贪心动画
            </NeonButton>
          </>
        }
      />

      <div className="catalog-toolbar">
        <div className="catalog-filters">
          {PLATFORMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`filter-pill${platform === item.key ? ' is-active' : ''}`}
              onClick={() => setPlatform(item.key)}
            >
              {item.label}
            </button>
          ))}
          <span className="filter-sep" />
          {DIFFICULTIES.map((item) => (
            <button
              key={String(item.key)}
              type="button"
              className={`filter-pill filter-pill--amber${difficulty === item.key ? ' is-active' : ''}`}
              onClick={() => setDifficulty(item.key)}
            >
              {item.label}
            </button>
          ))}
          <span className="filter-sep" />
          {STATUSES.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`filter-pill filter-pill--violet${status === item.key ? ' is-active' : ''}`}
              onClick={() => setStatus(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="搜索题号 / 标题 / 标签…" />
      </div>

      <div className="catalog-filters tag-row">
        {TAG_OPTIONS.map((item) => (
          <button
            key={item}
            type="button"
            className={`filter-pill filter-pill--violet${tag === item ? ' is-active' : ''}`}
            onClick={() => setTag(tag === item ? '' : item)}
          >
            {item}
          </button>
        ))}
      </div>

      {list.length > 0 ? (
        <div className="problem-grid">
          {list.map((problem) => (
            <article key={problem.id} className={`problem-card${mastered[problem.id] ? ' is-mastered' : ''}`}>
              <button type="button" className="problem-card__main" onClick={() => setOpenId(problem.id)}>
                <div className="problem-card__head">
                  <span className={`platform platform--${problem.platform}`}>{PLATFORM_NAMES[problem.platform]}</span>
                  <span className="mono dim">{problem.pid}</span>
                </div>
                <h3 className="problem-card__title">{problem.title}</h3>
                <p className="problem-card__summary">{problem.summary}</p>
                <div className="problem-card__tags">
                  <Chip tone="slate">{problemDifficultyLabel(problem.difficulty)}</Chip>
                  {problem.tags.slice(0, 3).map((item) => (
                    <Chip key={item} tone="slate">
                      {item}
                    </Chip>
                  ))}
                </div>
              </button>
              <div className="problem-card__foot">
                <button
                  type="button"
                  className={`mastery-btn${mastered[problem.id] ? ' is-on' : ''}`}
                  onClick={() => toggleMastered(problem.id)}
                >
                  {mastered[problem.id] ? '✓ 已掌握' : '标记掌握'}
                </button>
                {algorithmsForProblem(problem).length > 0 && (
                  <button
                    type="button"
                    className="link-btn link-btn--accent"
                    onClick={() => navigate({ name: 'algorithm', id: algorithmsForProblem(problem)[0] })}
                  >
                    看动画 →
                  </button>
                )}
                <button type="button" className="link-btn" onClick={() => setOpenId(problem.id)}>
                  查看详情 →
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="没有匹配的题目"
          description="试试换平台/难度/标签，或清空搜索条件。"
          action={
            <NeonButton
              onClick={() => {
                setPlatform('all');
                setDifficulty('all');
                setStatus('all');
                setTag('');
                setQuery('');
              }}
            >
              清空筛选
            </NeonButton>
          }
        />
      )}

      {openProblem &&
        createPortal(
          <div className="drawer-backdrop" onMouseDown={closeDrawer}>
            <aside className="problem-drawer" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
              <header className="problem-drawer__head">
                <div>
                  <span className={`platform platform--${openProblem.platform}`}>{PLATFORM_NAMES[openProblem.platform]}</span>
                  <span className="mono dim"> {openProblem.pid}</span>
                  <h2>{openProblem.title}</h2>
                </div>
                <button type="button" className="drawer-close" aria-label="关闭" onClick={closeDrawer}>
                  ✕
                </button>
              </header>

              <div className="problem-drawer__body">
                <Panel title="题目描述" subtitle="先读懂题目与样例，再看解题思路">
                  <p className="prose">{openProblem.summary}</p>
                  <div className="chip-row">
                    <Chip tone="amber">{problemDifficultyLabel(openProblem.difficulty)}</Chip>
                    {openProblem.tags.map((item) => (
                      <Chip key={item} tone="slate">
                        {item}
                      </Chip>
                    ))}
                  </div>
                  <p className="dim problem-desc__hint">
                    输入与期望输出见下方样例；题面版权归 {PLATFORM_NAMES[openProblem.platform]} 所有，应用内只保存原创摘要与样例。
                  </p>
                </Panel>

                {algorithmsForProblem(openProblem).length > 0 && (
                  <Panel title="配套动画" subtitle="点击直接看这条题对应的算法动画">
                    <div className="chip-row">
                      {algorithmsForProblem(openProblem).map((id) => {
                        const meta = getAlgorithm(id);
                        return meta ? (
                          <button
                            key={id}
                            type="button"
                            className="link-chip"
                            onClick={() => {
                              setOpenId(null);
                              navigate({ name: 'algorithm', id });
                            }}
                          >
                            {meta.title} →
                          </button>
                        ) : null;
                      })}
                    </div>
                  </Panel>
                )}

                {algorithmsForProblem(openProblem).length === 0 && openConcepts.length > 0 && (
                  <Panel title="可视化入口：知识点图解" subtitle="这道基础/综合题暂时没有单独的算法轨迹，先用可播放的图解建立直觉">
                    <p className="dim problem-desc__hint">不是静态图片：点进去可以播放、暂停、单步和跳帧；详细思路在下方「解题思路（小白版）」。</p>
                    <div className="chip-row">
                      {openConcepts.map((conceptId) => (
                        <button
                          key={conceptId}
                          type="button"
                          className="link-chip"
                          onClick={() => {
                            setOpenId(null);
                            navigate({ name: 'concept', id: conceptId });
                          }}
                        >
                          知识点图解：{conceptTitle(conceptId)} →
                        </button>
                      ))}
                    </div>
                  </Panel>
                )}

                {openProblem.samples.length > 0 && (
                  <Panel title="样例（原题 / 动画输入）" subtitle="原题样例用于理解题意；动画输入是适配算法 stdin 后的版本">
                    {openProblem.samples.map((sample, index) => (
                      <div key={index} className="sample-block">
                        <div className="sample-block__label">样例 {index + 1}</div>
                        <div className="sample-block__grid">
                          <pre>
                            <span className="mono dim">原题输入</span>
                            {'\n'}
                            {sample.input}
                          </pre>
                          <pre>
                            <span className="mono dim">原题输出</span>
                            {'\n'}
                            {sample.output}
                          </pre>
                        </div>
                        {sample.animationInput && (
                          <div className="sample-animation">
                            <pre>
                              <span className="mono dim">动画输入</span>
                              {'\n'}
                              {sample.animationInput}
                            </pre>
                            <NeonButton
                              variant="quiet"
                              onClick={() => {
                                const algoId = algorithmsForProblem(openProblem)[0];
                                if (!algoId) return;
                                try {
                                  localStorage.setItem(`codeverse:algo-input:${algoId}`, sample.animationInput ?? '');
                                } catch {
                                  // 隐私模式下仍可跳转，只是不保存
                                }
                                setOpenId(null);
                                navigate({ name: 'algorithm', id: algoId });
                              }}
                            >
                              用此动画输入看动画
                            </NeonButton>
                          </div>
                        )}
                        {sample.explain && <p className="dim sample-block__note">{sample.explain}</p>}
                      </div>
                    ))}
                  </Panel>
                )}

                {openProblem.solution && (
                  <Panel title="参考代码与逐行讲解" subtitle="先看代码结构，再对照样例和行号理解每一步">
                    <ProblemSolutionView
                      solution={openProblem.solution}
                      sampleInput={openProblem.samples[0]?.animationInput ?? openProblem.samples[0]?.input ?? ''}
                      onOpenAnimation={animationTarget ? openProblemAnimation : undefined}
                      animationLabel={animationTarget?.kind === 'algorithm' ? '看对应算法动画' : '看对应知识点动画'}
                    />
                  </Panel>
                )}

                {THINKING[openProblem.id] && (
                  <Panel
                    title={
                      <span>
                        解题思路（小白版） <span className="beginner-tag">BEGINNER</span>
                      </span>
                    }
                    subtitle="先想暴力，再找关键观察，配合动画食用"
                    className="beginner-panel"
                  >
                    <MarkdownBlock markdown={THINKING[openProblem.id]} />
                  </Panel>
                )}

              </div>

              <footer className="problem-drawer__foot">
                {algorithmsForProblem(openProblem).length > 0 && (
                  <NeonButton
                    variant="primary"
                    onClick={() => {
                      setOpenId(null);
                      navigate({ name: 'algorithm', id: algorithmsForProblem(openProblem)[0] });
                    }}
                  >
                    看动画 →
                  </NeonButton>
                )}
                {algorithmsForProblem(openProblem).length === 0 && openConcepts.length > 0 && (
                  <NeonButton
                    variant="primary"
                    onClick={() => {
                      setOpenId(null);
                      navigate({ name: 'concept', id: openConcepts[0] });
                    }}
                  >
                    看知识点动画 →
                  </NeonButton>
                )}
                <NeonButton variant={mastered[openProblem.id] ? 'quiet' : 'primary'} onClick={() => toggleMastered(openProblem.id)}>
                  {mastered[openProblem.id] ? '✓ 已掌握（点击取消）' : '标记为已掌握'}
                </NeonButton>
                <NeonButton onClick={() => void window.codeverse?.openExternal(openProblem.url)}>打开原题 ↗</NeonButton>
              </footer>
            </aside>
          </div>,
          document.body,
        )}
    </div>
  );
}
