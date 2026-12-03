import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from '@/app/router';
import { rememberRoute } from '@/app/navMemory';
import { LECTURES, lecturesOf, LECTURE_COURSES } from '@content/lectures/index';
import type { Lecture, LectureCourse } from '@content/lectures/types';
import { linksForLecture } from '@/lectures/link';
import { theorySceneForLecture } from '@/lectures/scenes';
import { getAlgorithm } from '@content/catalog/registry';
import { getExampleDetail, exampleAlgorithms, exampleAlgorithmLinks, EXAMPLE_SAMPLES } from '@content/lectures/example-details';
import { detailFor } from '@content/lectures/details';
import { sceneFor } from '@content/concepts/scenes';
import { ConceptStage } from '@/concepts/ConceptStage';
import { Chip, EmptyState, NeonButton, PageHeader, Panel } from '@/components/ui';

const PROGRESS_KEY = 'codeverse:lecture-done';
const COURSE_KEY = 'codeverse:knowledge:course';
const SELECTED_PREFIX = 'codeverse:knowledge:selected:';

export function courseOfLecture(id: string | undefined): LectureCourse {
  if (id?.startsWith('prog-')) return 'prog';
  if (id?.startsWith('algo-')) return 'algo';
  if (id?.startsWith('summer-')) return 'summer';
  return 'ds';
}

export function readCourse(): LectureCourse {
  try {
    const value = localStorage.getItem(COURSE_KEY);
    return value === 'prog' || value === 'ds' || value === 'algo' || value === 'summer' ? value : 'ds';
  } catch {
    return 'ds';
  }
}

export function readSelected(course: LectureCourse): string | undefined {
  try {
    const value = localStorage.getItem(`${SELECTED_PREFIX}${course}`);
    return value && LECTURES.some((lecture) => lecture.id === value && lecture.course === course) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function rememberCourse(course: LectureCourse, lectureId?: string): void {
  try {
    localStorage.setItem(COURSE_KEY, course);
    if (lectureId) localStorage.setItem(`${SELECTED_PREFIX}${course}`, lectureId);
  } catch {
    // 隐私模式不影响页面
  }
  if (lectureId) rememberRoute({ name: 'knowledge', lecture: lectureId });
}

function loadProgress(): Set<string> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function exampleLinks(lecture: Lecture, example: Lecture['examples'][number]) {
  const ids = exampleAlgorithms(lecture.id, example);
  const mapped = exampleAlgorithmLinks(lecture.id, example.title, ids);
  const specific = mapped
    .filter((link) => link.relation === 'specific')
    .map((link) => ({ link, meta: getAlgorithm(link.id) }))
    .filter((item): item is { link: (typeof mapped)[number]; meta: NonNullable<ReturnType<typeof getAlgorithm>> } => Boolean(item.meta));
  const related = mapped
    .filter((link) => link.relation === 'related')
    .map((link) => ({ link, meta: getAlgorithm(link.id) }))
    .filter((item): item is { link: (typeof mapped)[number]; meta: NonNullable<ReturnType<typeof getAlgorithm>> } => Boolean(item.meta));
  return {
    algorithms: mapped.map((item) => getAlgorithm(item.id)).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    specific,
    related,
    missing: mapped.filter((item) => !getAlgorithm(item.id)).map((item) => item.id),
  };
}

function exampleTheory(lecture: Lecture, example: Lecture['examples'][number]): string | undefined {
  return example.concept ? example.concept : undefined;
}

export function KnowledgeGraphPage() {
  const { navigate, route } = useRouter();
  const initialLecture = route.name === 'knowledge' ? route.lecture : undefined;
  const initialCourse = initialLecture ? courseOfLecture(initialLecture) : readCourse();
  const [course, setCourse] = useState<LectureCourse>(initialCourse);
  const [query, setQuery] = useState(route.name === 'knowledge' ? route.q ?? '' : '');
  const [done, setDone] = useState<Set<string>>(loadProgress);
  const all = useMemo(() => lecturesOf(course), [course]);
  const list = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return all;
    return all.filter((item) =>
      [item.title, item.summary, item.source, ...item.points.flatMap((point) => [point.title, point.summary]), ...item.examples.flatMap((example) => [example.title, example.description])]
        .join(' ')
        .toLowerCase()
        .includes(keyword),
    );
  }, [all, query]);
  const [selectedId, setSelectedId] = useState(
    initialLecture ?? readSelected(initialCourse) ?? lecturesOf(initialCourse)[0]?.id ?? '',
  );
  const [showTheory, setShowTheory] = useState(route.name === 'knowledge' && route.theory === true);
  const [keyOnly, setKeyOnly] = useState(false);
  const detailRef = useRef<HTMLDivElement>(null);
  const lecture = list.find((item) => item.id === selectedId) ?? list[0];
  const indexInList = lecture ? list.findIndex((item) => item.id === lecture.id) : -1;
  const prev = indexInList > 0 ? list[indexInList - 1] : undefined;
  const next = indexInList >= 0 && indexInList < list.length - 1 ? list[indexInList + 1] : undefined;
  const doneCount = useMemo(() => all.filter((item) => done.has(item.id)).length, [all, done]);

  useEffect(() => {
    if (list.length > 0 && !list.some((item) => item.id === selectedId)) {
      setSelectedId(list[0].id);
    }
  }, [list, selectedId]);

  const selectLecture = (id: string) => {
    setSelectedId(id);
    setShowTheory(false);
    setKeyOnly(false);
    rememberCourse(course, id);
  };

  const changeCourse = (nextCourse: LectureCourse) => {
    setCourse(nextCourse);
    setQuery('');
    setShowTheory(false);
    setKeyOnly(false);
    const nextId = readSelected(nextCourse) ?? lecturesOf(nextCourse)[0]?.id;
    if (nextId) {
      setSelectedId(nextId);
      rememberCourse(nextCourse, nextId);
    } else {
      setSelectedId('');
      rememberCourse(nextCourse);
    }
  };

  const toggleDone = (id: string) => {
    setDone((current) => {
      const nextSet = new Set(current);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify([...nextSet]));
      } catch {
        // 忽略隐私模式下的写入失败
      }
      return nextSet;
    });
  };

  const links = useMemo(() => (lecture ? linksForLecture(lecture) : undefined), [lecture]);
  const theorySceneId = lecture ? theorySceneForLecture(lecture) : undefined;
  const theoryScene = theorySceneId ? sceneFor(theorySceneId) : undefined;
  const detail = lecture ? detailFor(lecture.id) : undefined;
  const covered = Boolean((links && links.algorithms.length > 0) || theoryScene);
  useEffect(() => {
    if (route.name !== 'knowledge' || !route.read) return;
    const timer = window.setTimeout(() => detailRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 160);
    return () => window.clearTimeout(timer);
  }, [route, lecture?.id]);
  const totalPoints = useMemo(() => LECTURES.reduce((sum, item) => sum + item.points.length, 0), []);
  const totalExamples = useMemo(() => LECTURES.reduce((sum, item) => sum + item.examples.length, 0), []);

  if (all.length === 0) {
    return (
      <div className="page">
        <EmptyState title="还没有讲义图谱" description="把讲义放到 content/lectures/ 并重新构建即可。" />
      </div>
    );
  }

  return (
    <div className="page page--knowledge">
      <PageHeader
        kicker="KNOWLEDGE MAP / 讲义知识图谱"
        title="讲义知识图谱"
        description={`已导入 ${LECTURES.length} 份讲义、${totalPoints} 个知识点、${totalExamples} 个例题，按课程与讲义顺序整理，并自动关联到已有动画和题库。`}
        actions={
          <>
            <NeonButton variant="primary" onClick={() => navigate({ name: 'concepts' })}>
              知识点动画
            </NeonButton>
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'handbook' })}>
              打开手册
            </NeonButton>
          </>
        }
      />

      <div className="knowledge-import-note">
        <strong>来源</strong>
        数据结构部分来自你提供的 14 份 PDF（去重后 6 章 + 3 份图算法补充）；算法部分来自《算法设计与分析》27 份 PPTX；程序设计部分来自第 1–10 章 PDF；暑期编程综合实践来自 2025 级课程资料与 EOJ 专题。当前共 {LECTURES.length} 份讲义，都已有算法动画或理论图解；不需要代码的理论课用独立图解讲清。来源顺序按课程/课件编号排列；P7、P16 出现两次是两份不同课件，没有自动重排，先修推荐见每讲「自学步骤」。
      </div>

      <div className="knowledge-course-tabs">
        {LECTURE_COURSES.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`filter-pill${course === item.key ? ' is-active' : ''}`}
            onClick={() => changeCourse(item.key)}
          >
            {item.title} <span className="dim">({item.count})</span>
          </button>
        ))}
        <span className="dim knowledge-course-note">
          {LECTURE_COURSES.find((item) => item.key === course)?.subtitle} · 已学 {doneCount}/{all.length}
        </span>
      </div>

      <div className="knowledge-search">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索讲义标题、知识点、例题…"
          aria-label="搜索讲义"
        />
        {query && (
          <button type="button" className="mini-btn" onClick={() => setQuery('')}>
            清除
          </button>
        )}
      </div>

      <div className="knowledge-layout">
        <aside className="knowledge-nav">
          <div className="knowledge-nav__head">
            <span>讲义顺序</span>
            <span className="mono dim">{list.length} 份</span>
          </div>
          <ol className="knowledge-nav__list">
            {list.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`knowledge-nav__item${item.id === lecture?.id ? ' is-active' : ''}`}
                  onClick={() => selectLecture(item.id)}
                >
                  <span className="mono">{String(item.order).padStart(2, '0')}</span>
                  <span>{item.title}</span>
                  {done.has(item.id) && <span className="knowledge-nav__done">✓</span>}
                </button>
              </li>
            ))}
          </ol>
        </aside>

        {lecture ? (
        <div className="knowledge-detail">
          <div className="knowledge-detail__head">
            <div>
              <div className="kicker">
                {course === 'prog' ? 'PROGRAMMING' : course === 'ds' ? 'DATA STRUCTURES' : course === 'summer' ? 'SUMMER PRACTICE' : 'ALGORITHM DESIGN'} / {String(lecture.order).padStart(2, '0')}
              </div>
              <h2>{lecture.title}</h2>
              <p>{lecture.summary}</p>
              <div className="chip-row">
                <Chip tone="slate">{lecture.source}</Chip>
                <Chip tone="cyan">{lecture.points.length} 个知识点</Chip>
                <Chip tone="violet">{lecture.examples.length} 个例题</Chip>
              </div>
            </div>
            <div className="knowledge-detail__actions">
              <button type="button" className="mini-btn" disabled={!prev} onClick={() => prev && selectLecture(prev.id)} title={query ? '在当前搜索结果内切换' : '按课程顺序切换'}>
                ← 上一讲
              </button>
              <button type="button" className="mini-btn" disabled={!next} onClick={() => next && selectLecture(next.id)} title={query ? '在当前搜索结果内切换' : '按课程顺序切换'}>
                下一讲 →
              </button>
              <button type="button" className={`mini-btn${done.has(lecture.id) ? ' is-active' : ''}`} onClick={() => toggleDone(lecture.id)}>
                {done.has(lecture.id) ? '✓ 已学' : '标记已学'}
              </button>
            </div>
          </div>

          <Panel title="自学步骤" subtitle="按这个顺序过一遍，比只收藏讲义更有效">
            <ol className="knowledge-steps">
              <li>
                <span className="mono">01</span>
                <div>
                  <strong>先建立框架</strong>
                  <p>按顺序读下面的 {lecture.points.length} 个知识点，遇到公式先自己推一遍，再看讲义结论。</p>
                </div>
              </li>
              <li>
                <span className="mono">02</span>
                <div>
                  <strong>再看动画</strong>
                  <p>{links && links.algorithms.length > 0 ? '本讲有配套动画，先预测下一步，再播放验证。' : '本讲没有直接动画时，用知识点页的图解建立直觉。'}</p>
                </div>
              </li>
              <li>
                <span className="mono">03</span>
                <div>
                  <strong>用例题检查</strong>
                  <p>遮住答案手算 1–2 个例题，再对照讲义描述；做不出来就回到对应知识点。</p>
                </div>
              </li>
              <li>
                <span className="mono">04</span>
                <div>
                  <strong>去题库落地</strong>
                  <p>{links && links.problems.length > 0 ? `做 ${Math.min(links.problems.length, 3)} 道相关题，至少手写一遍完整代码。` : '到题库找同标签题目，至少手写一遍完整代码。'}</p>
                </div>
              </li>
            </ol>
          </Panel>

          <Panel title="讲义精读 · 从头讲透" subtitle={detail ? `${detail.sections.length} 节 · 重难点标红，例子/易错点单独成块` : '精读内容正在补全'}>
            {detail ? (
              <div className="lecture-detail" ref={detailRef}>
                <div className="lecture-detail__toolbar">
                  <span className="dim">
                    {detail.sections.reduce((sum, section) => sum + section.paragraphs.join('').length, 0)} 字 · 建议慢慢读
                  </span>
                  <button type="button" className={`mini-btn${keyOnly ? ' is-active' : ''}`} onClick={() => setKeyOnly((value) => !value)}>
                    {keyOnly ? '显示全部' : '只看重难点'}
                  </button>
                </div>
                <p className="lecture-detail__intro">{detail.intro}</p>
                {detail.sections.map((section, index) => (
                  keyOnly && !section.key ? null : (
                  <article key={section.title} className="lecture-section">
                    <div className="lecture-section__head">
                      <span className="mono">{String(index + 1).padStart(2, '0')}</span>
                      <h3>{section.title}</h3>
                      {section.key && <span className="lecture-section__key">重点 / 高频</span>}
                    </div>
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                    ))}
                    {section.code && (
                      <pre className="lecture-code">
                        <code>{section.code}</code>
                      </pre>
                    )}
                    {section.example && (
                      <div className="lecture-note lecture-note--example">
                        <span className="lecture-note__label">例子</span>
                        <p>{section.example}</p>
                      </div>
                    )}
                    {section.tip && (
                      <div className="lecture-note lecture-note--tip">
                        <span className="lecture-note__label">易错 / 记忆</span>
                        <p>{section.tip}</p>
                      </div>
                    )}
                  </article>
                  )
                ))}
              </div>
            ) : (
              <p className="dim">这一讲的精读正文还在整理，先看下面的提纲、动画与例题。</p>
            )}
          </Panel>

          <Panel title="本讲提纲" subtitle="精读前先扫一遍，知道这一讲分几块">
            <ol className="knowledge-points">
              {lecture.points.map((point) => (
                <li key={point.title}>
                  <strong>{point.title}</strong>
                  <p>{point.summary}</p>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="例题与可视化入口" subtitle="优先看已有动画；理论课看本讲图解">
            <div className="knowledge-examples">
              {lecture.examples.map((example) => {
                const exampleLink = exampleLinks(lecture, example);
                const exampleScene = exampleTheory(lecture, example);
                const detail = getExampleDetail(lecture.id, example);
                const explanation = example.explanation ?? detail.explanation ?? example.description;
                const mapping = exampleLink.specific[0]?.meta;
                const mappedCode = mapping?.files[mapping.entry];
                const hasCustomCode = Boolean(example.code ?? detail.code);
                const code = example.code ?? detail.code ?? mappedCode;
                const language = example.language ?? detail.language ?? 'cpp';
                const codeKind = hasCustomCode
                  ? detail.kind ?? (language === 'text' ? 'pseudo' : 'fragment')
                  : mappedCode
                    ? 'full'
                    : undefined;
                const kindLabel =
                  codeKind === 'full'
                    ? '完整程序'
                    : codeKind === 'fragment'
                      ? '代码片段'
                      : codeKind === 'pseudo'
                        ? '伪代码'
                        : codeKind === 'text'
                          ? '文字说明'
                          : '';
                const sample = EXAMPLE_SAMPLES[`${lecture.id}::${example.title}`];
                return (
                  <div key={example.title} className="knowledge-example">
                    <div className="knowledge-example__head">
                      <strong>{example.title}</strong>
                      <span className={`knowledge-example__badge${exampleLink.specific.length ? ' is-animated' : ''}`}>
                        {exampleLink.specific.length ? '本题动画' : exampleLink.related.length ? '相关演示' : code ? '代码' : '讲解'}
                      </span>
                    </div>
                    <p>{example.description}</p>
                    <div className="chip-row">
                      {exampleLink.specific.slice(0, 4).map(({ meta }) => (
                        <button
                          key={meta.id}
                          type="button"
                          className="link-chip"
                          onClick={() =>
                            navigate({
                              name: 'algorithm',
                              id: meta.id,
                              sampleInput: sample?.input,
                              sampleOutput: sample?.output,
                              sampleLabel: sample ? example.title : undefined,
                            })
                          }
                        >
                          看本题动画：{meta.title} →
                        </button>
                      ))}
                      {exampleLink.related.slice(0, 4).map(({ link, meta }) => (
                        <button key={meta.id} type="button" className="link-chip link-chip--related" onClick={() => navigate({ name: 'algorithm', id: meta.id })}>
                          相关演示：{meta.title} →
                        </button>
                      ))}
                      {exampleLink.related.map(({ link }) => (
                        <span key={`${link.id}-note`} className="knowledge-example__relation">
                          {link.note ?? '相关演示不等同于本题专用动画。'}
                        </span>
                      ))}
                      {exampleLink.specific.length === 0 && exampleLink.related.length === 0 && exampleScene && (
                        <span className="missing-chip missing-chip--covered">本讲有理论图解</span>
                      )}
                      {exampleLink.specific.length === 0 && exampleLink.related.length === 0 && !exampleScene && (
                        <span className="missing-chip">暂无独立动画 · 有讲解</span>
                      )}
                    </div>
                    <details className="knowledge-example__detail">
                      <summary>详细讲解{code ? '与代码' : ''}</summary>
                      <p className="knowledge-example__explanation">{explanation}</p>
                      {code ? (
                        <pre className="knowledge-example__code">
                          <code>{code}</code>
                        </pre>
                      ) : (
                        <p className="knowledge-example__no-code">本题是概念/手算例题，没有独立可运行代码；按上面的步骤推演即可。</p>
                      )}
                      <span className="knowledge-example__lang">
                        {language === 'cpp' ? 'C++' : language === 'python' ? 'Python' : '文字'}
                        {kindLabel ? ` · ${kindLabel}` : ''}
                      </span>
                    </details>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="knowledge-columns">
            <Panel title="本讲配套动画">
              {links && links.algorithms.length > 0 ? (
                <div className="chip-row">
                  {links.algorithms.map((meta) => (
                    <button key={meta.id} type="button" className="link-chip" onClick={() => navigate({ name: 'algorithm', id: meta.id })}>
                      {meta.title} →
                    </button>
                  ))}
                </div>
              ) : (
                <p className="dim">这份讲义暂时没有直接对应的动画。</p>
              )}
              {links && links.missing.length > 0 && !covered && (
                <p className="knowledge-missing">本讲还有未覆盖内容：{links.missing.join('、')}</p>
              )}
              {theoryScene && (
                <div className="knowledge-theory-entry">
                  <span className="dim">理论课没有代码动画，已补一份独立图解：</span>
                  <button type="button" className="link-chip" onClick={() => setShowTheory((value) => !value)}>
                    {showTheory ? '收起图解' : '打开理论图解 →'}
                  </button>
                </div>
              )}
            </Panel>

            <Panel title="相关例题（题库）">
              {links && links.problems.length > 0 ? (
                <div className="chip-row">
                  {links.problems.slice(0, 8).map((problem) => (
                    <button key={problem.id} type="button" className="link-chip" onClick={() => navigate({ name: 'problems', focus: problem.id })}>
                      {problem.title}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="dim">暂无直接关联的题库题；可先看本讲动画。</p>
              )}
            </Panel>
          </div>
        </div>
        ) : (
          <div className="knowledge-detail">
            <EmptyState
              title="没有匹配的讲义"
              description={`当前课程与搜索词「${query}」没有结果；可以清除搜索继续浏览。`}
              action={
                <button type="button" className="mini-btn" onClick={() => setQuery('')}>
                  清除搜索
                </button>
              }
            />
          </div>
        )}
      </div>

      {showTheory && theoryScene && (
        <div className="theory-modal" role="dialog" aria-modal="true" aria-label="理论图解" onMouseDown={() => setShowTheory(false)}>
          <div className="theory-modal__panel" onMouseDown={(event) => event.stopPropagation()}>
            <header className="theory-modal__head">
              <div>
                <span className="kicker">THEORY / 理论图解</span>
                <strong>{lecture?.title}</strong>
              </div>
              <button type="button" className="mini-btn" onClick={() => setShowTheory(false)}>
                关闭图解
              </button>
            </header>
            <div className="knowledge-theory-stage">
              <ConceptStage scene={theoryScene} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
