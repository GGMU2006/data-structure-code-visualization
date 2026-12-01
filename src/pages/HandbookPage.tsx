import { useRouter } from '@/app/router';
import { CHAPTERS, CHAPTER_MAP } from '@content/handbook/index';
import { getAlgorithm } from '@content/catalog/registry';
import { Chip, NeonButton, PageHeader, Panel } from '@/components/ui';

export function HandbookPage({ slug }: { slug?: string }) {
  const { navigate } = useRouter();
  const chapter = (slug ? CHAPTER_MAP.get(slug) : undefined) ?? CHAPTERS[0];
  const index = CHAPTERS.findIndex((item) => item.slug === chapter.slug);
  const prev = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];

  return (
    <div className="page page--handbook">
      <PageHeader
        kicker="HANDBOOK / 离线手册"
        title="学习手册"
        description="14 章原创讲义：原理、复杂度、易错点，并与动画、OJ 题目交叉引用。无网络也能读。"
      />

      <div className="handbook-layout">
        <aside className="handbook-nav">
          <div className="handbook-nav__head">
            <span>章节目录</span>
            <span className="mono dim">{CHAPTERS.length} CH</span>
          </div>
          <ol className="handbook-nav__list">
            {CHAPTERS.map((item, itemIndex) => (
              <li key={item.slug}>
                <button
                  type="button"
                  className={`handbook-nav__item${item.slug === chapter.slug ? ' is-active' : ''}`}
                  onClick={() => navigate({ name: 'handbook', slug: item.slug })}
                >
                  <span className="handbook-nav__no">{String(itemIndex + 1).padStart(2, '0')}</span>
                  <span className="handbook-nav__title">{item.title}</span>
                  <span className="handbook-nav__minutes">{item.minutes}′</span>
                </button>
              </li>
            ))}
          </ol>
        </aside>

        <article className="handbook-body">
          <header className="handbook-body__head">
            <div className="kicker">
              CHAPTER {String(index + 1).padStart(2, '0')} / {String(CHAPTERS.length).padStart(2, '0')}
            </div>
            <h2 className="handbook-title">{chapter.title}</h2>
            <p className="page-desc">{chapter.summary}</p>
            <div className="handbook-meta">
              <Chip tone="cyan">预计 {chapter.minutes} 分钟</Chip>
              <Chip tone="slate">{chapter.algorithms.length} 个配套动画</Chip>
            </div>
          </header>

          <Panel title="正文" subtitle="Markdown 内容在 Phase 7 注入">
            <div className="notice notice--inline">
              <span className="notice__icon" aria-hidden>
                ◈
              </span>
              <div>
                <strong>正文建设中</strong>
                <p>章节结构与深链已经就绪；讲义内容会随动画内容一起补齐，并支持从正文跳到对应动画。</p>
              </div>
            </div>
          </Panel>

          {chapter.algorithms.length > 0 && (
            <Panel title="配套动画">
              <div className="chip-row">
                {chapter.algorithms.map((id) => {
                  const meta = getAlgorithm(id);
                  return meta ? (
                    <button
                      key={id}
                      type="button"
                      className="link-chip"
                      onClick={() => navigate({ name: 'algorithm', id })}
                    >
                      {meta.title} →
                    </button>
                  ) : (
                    <Chip key={id} tone="slate">
                      {id} · 待注入
                    </Chip>
                  );
                })}
              </div>
            </Panel>
          )}

          <footer className="handbook-foot">
            <NeonButton
              variant="quiet"
              disabled={!prev}
              onClick={() => prev && navigate({ name: 'handbook', slug: prev.slug })}
            >
              ← {prev ? prev.title : '已是第一章'}
            </NeonButton>
            <NeonButton
              variant="quiet"
              disabled={!next}
              onClick={() => next && navigate({ name: 'handbook', slug: next.slug })}
            >
              {next ? next.title : '已是最后一章'} →
            </NeonButton>
          </footer>
        </article>
      </div>
    </div>
  );
}
