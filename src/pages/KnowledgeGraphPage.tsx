import { useEffect, useMemo, useState } from 'react';
import { useRouter } from '@/app/router';
import { LECTURES, lecturesOf, LECTURE_COURSES } from '@content/lectures/index';
import type { Lecture, LectureCourse } from '@content/lectures/types';
import { linksForLecture } from '@/lectures/link';
import { theorySceneForLecture } from '@/lectures/scenes';
import { sceneFor } from '@content/concepts/scenes';
import { ConceptStage } from '@/concepts/ConceptStage';
import { Chip, EmptyState, NeonButton, PageHeader, Panel } from '@/components/ui';

const PROGRESS_KEY = 'codeverse:lecture-done';

function loadProgress(): Set<string> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function exampleLinks(lecture: Lecture, example: Lecture['examples'][number]) {
  return linksForLecture({
    ...lecture,
    title: example.title,
    summary: example.description,
    points: [],
    examples: [],
  });
}

export function KnowledgeGraphPage() {
  const { navigate, route } = useRouter();
  const initialLecture = route.name === 'knowledge' ? route.lecture : undefined;
  const [course, setCourse] = useState<LectureCourse>(initialLecture?.startsWith('algo-') ? 'algo' : 'ds');
  const [query, setQuery] = useState('');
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
  const [selectedId, setSelectedId] = useState(initialLecture ?? all[0]?.id ?? '');
  const [showTheory, setShowTheory] = useState(route.name === 'knowledge' && route.theory === true);
  const lecture = list.find((item) => item.id === selectedId) ?? list[0];
  const indexInCourse = lecture ? all.findIndex((item) => item.id === lecture.id) : -1;
  const prev = indexInCourse > 0 ? all[indexInCourse - 1] : undefined;
  const next = indexInCourse >= 0 && indexInCourse < all.length - 1 ? all[indexInCourse + 1] : undefined;
  const doneCount = useMemo(() => all.filter((item) => done.has(item.id)).length, [all, done]);

  useEffect(() => {
    if (!list.some((item) => item.id === selectedId)) setSelectedId(list[0]?.id ?? '');
  }, [course, list, selectedId]);

  const selectLecture = (id: string) => {
    setSelectedId(id);
    setShowTheory(false);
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
  const totalPoints = useMemo(() => LECTURES.reduce((sum, item) => sum + item.points.length, 0), []);
  const totalExamples = useMemo(() => LECTURES.reduce((sum, item) => sum + item.examples.length, 0), []);

  if (!lecture) {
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
        数据结构部分来自你提供的 14 份 PDF（去重后 6 章 + 3 份图算法补充）；算法部分来自《算法设计与分析》27 份 PPTX。已自动关联动画；标注「待补全」的条目是当前 95 条可视化尚未覆盖、且没有理论图解的算法/例题，会在后续内容批次补上。
      </div>

      <div className="knowledge-course-tabs">
        {LECTURE_COURSES.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`filter-pill${course === item.key ? ' is-active' : ''}`}
            onClick={() => { setCourse(item.key); setShowTheory(false); }}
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
                  className={`knowledge-nav__item${item.id === lecture.id ? ' is-active' : ''}`}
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

        <div className="knowledge-detail">
          <div className="knowledge-detail__head">
            <div>
              <div className="kicker">
                {course === 'ds' ? 'DATA STRUCTURES' : 'ALGORITHM DESIGN'} / {String(lecture.order).padStart(2, '0')}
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
              <button type="button" className="mini-btn" disabled={!prev} onClick={() => prev && selectLecture(prev.id)}>
                ← 上一讲
              </button>
              <button type="button" className="mini-btn" disabled={!next} onClick={() => next && selectLecture(next.id)}>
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

          <Panel title="知识点" subtitle="按讲义顺序提炼">
            <ol className="knowledge-points">
              {lecture.points.map((point) => (
                <li key={point.title}>
                  <strong>{point.title}</strong>
                  <p>{point.summary}</p>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="例题与可视化入口" subtitle="优先看已有动画；没有动画的标为待补全">
            <div className="knowledge-examples">
              {lecture.examples.map((example) => {
                const exampleLink = exampleLinks(lecture, example);
                return (
                  <div key={example.title} className="knowledge-example">
                    <div className="knowledge-example__head">
                      <strong>{example.title}</strong>
                      {exampleLink.missing.length > 0 && <Chip tone="amber">待补全</Chip>}
                    </div>
                    <p>{example.description}</p>
                    <div className="chip-row">
                      {exampleLink.algorithms.slice(0, 4).map((meta) => (
                        <button key={meta.id} type="button" className="link-chip" onClick={() => navigate({ name: 'algorithm', id: meta.id })}>
                          看动画：{meta.title} →
                        </button>
                      ))}
                      {exampleLink.missing.map((item) => (
                        <span key={item} className="missing-chip">
                          待补全：{item}
                        </span>
                      ))}
                    </div>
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
              {links && links.missing.length > 0 && !theoryScene && (
                <p className="knowledge-missing">待补全：{links.missing.join('、')}</p>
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
      </div>

      {showTheory && theoryScene && (
        <Panel title="理论图解" subtitle="不执行代码，只用分镜讲清概念">
          <div className="knowledge-theory-stage">
            <ConceptStage scene={theoryScene} />
          </div>
        </Panel>
      )}
    </div>
  );
}
