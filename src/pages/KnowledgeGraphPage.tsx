import { useEffect, useMemo, useState } from 'react';
import { useRouter } from '@/app/router';
import { LECTURES, lecturesOf, LECTURE_COURSES } from '@content/lectures/index';
import type { Lecture, LectureCourse } from '@content/lectures/types';
import { linksForLecture } from '@/lectures/link';
import { Chip, EmptyState, NeonButton, PageHeader, Panel } from '@/components/ui';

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
  const { navigate } = useRouter();
  const [course, setCourse] = useState<LectureCourse>('ds');
  const list = useMemo(() => lecturesOf(course), [course]);
  const [selectedId, setSelectedId] = useState(list[0]?.id ?? '');
  const lecture = list.find((item) => item.id === selectedId) ?? list[0];

  useEffect(() => {
    if (!list.some((item) => item.id === selectedId)) setSelectedId(list[0]?.id ?? '');
  }, [course, list, selectedId]);

  const links = useMemo(() => (lecture ? linksForLecture(lecture) : undefined), [lecture]);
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
        数据结构部分来自你提供的 14 份 PDF（去重后 6 章 + 3 份图算法补充）；算法部分来自《算法设计与分析》27 份 PPTX。已自动关联动画；标注「待补全」的条目是当前 95 条可视化尚未覆盖的算法/例题，会在后续内容批次补上。
      </div>

      <div className="knowledge-course-tabs">
        {LECTURE_COURSES.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`filter-pill${course === item.key ? ' is-active' : ''}`}
            onClick={() => setCourse(item.key)}
          >
            {item.title} <span className="dim">({item.count})</span>
          </button>
        ))}
        <span className="dim knowledge-course-note">{LECTURE_COURSES.find((item) => item.key === course)?.subtitle}</span>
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
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className="mono">{String(item.order).padStart(2, '0')}</span>
                  <span>{item.title}</span>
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
          </div>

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
              {links && links.missing.length > 0 && (
                <p className="knowledge-missing">待补全：{links.missing.join('、')}</p>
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
    </div>
  );
}
