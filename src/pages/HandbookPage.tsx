import { useMemo } from 'react';
import { marked } from 'marked';
import { useRouter } from '@/app/router';
import { CHAPTERS, CHAPTER_MAP, chapterBody } from '@content/handbook/index';
import { getAlgorithm } from '@content/catalog/registry';
import { Chip, NeonButton, Panel } from '@/components/ui';

marked.setOptions({ gfm: true, breaks: false });

export function HandbookPage({ slug }: { slug?: string }) {
  const { navigate } = useRouter();
  const chapter = (slug ? CHAPTER_MAP.get(slug) : undefined) ?? CHAPTERS[0];
  const index = CHAPTERS.findIndex((item) => item.slug === chapter.slug);
  const prev = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];
  const body = chapterBody(chapter.slug);

  const html = useMemo(() => (body ? (marked.parse(body) as string) : ''), [body]);

  const onArticleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const anchor = target.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href') ?? '';
    if (href.startsWith('algo:')) {
      event.preventDefault();
      navigate({ name: 'algorithm', id: href.slice('algo:'.length) });
    } else if (href.startsWith('handbook:')) {
      event.preventDefault();
      navigate({ name: 'handbook', slug: href.slice('handbook:'.length) });
    } else if (href.startsWith('http')) {
      event.preventDefault();
      void window.codeverse?.openExternal(href);
    }
  };

  return (
    <div className="page page--handbook">
      <header className="handbook-hero">
        <div>
          <div className="kicker">HANDBOOK / 离线手册</div>
          <h1 className="page-title">学习手册</h1>
          <p className="page-desc">14 章原创讲义：原理、复杂度、易错点，并与动画、OJ 题目交叉引用。无网络也能读。</p>
        </div>
        <div className="handbook-hero__meta">
          <Chip tone="cyan">共 {CHAPTERS.length} 章</Chip>
          <Chip tone="violet">{CHAPTERS.reduce((sum, item) => sum + item.minutes, 0)} 分钟</Chip>
          <Chip tone="slate">原创内容</Chip>
        </div>
      </header>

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

          {html ? (
            <div className="handbook-md" onClick={onArticleClick} dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <Panel title="正文" subtitle="内容按章节批次注入">
              <div className="notice notice--inline">
                <span className="notice__icon" aria-hidden>
                  ◈
                </span>
                <div>
                  <strong>正文建设中</strong>
                  <p>章节结构与深链已经就绪；讲义内容会随动画内容一起补齐。</p>
                </div>
              </div>
            </Panel>
          )}

          {chapter.algorithms.length > 0 && (
            <Panel title="配套动画">
              <div className="chip-row">
                {chapter.algorithms.map((id) => {
                  const meta = getAlgorithm(id);
                  return meta ? (
                    <button key={id} type="button" className="link-chip" onClick={() => navigate({ name: 'algorithm', id })}>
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
            <NeonButton variant="quiet" disabled={!prev} onClick={() => prev && navigate({ name: 'handbook', slug: prev.slug })}>
              ← {prev ? prev.title : '已是第一章'}
            </NeonButton>
            <NeonButton variant="quiet" disabled={!next} onClick={() => next && navigate({ name: 'handbook', slug: next.slug })}>
              {next ? next.title : '已是最后一章'} →
            </NeonButton>
          </footer>
        </article>
      </div>
    </div>
  );
}
