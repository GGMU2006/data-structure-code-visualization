import { useEffect, useMemo, useRef } from 'react';
import { marked } from 'marked';
import { useRouter } from '@/app/router';
import { EmptyState, NeonButton, PageHeader } from '@/components/ui';
import MANUAL from '../../docs/USER-GUIDE.md?raw';

marked.setOptions({ gfm: true, breaks: false });

interface TocItem {
  id: string;
  title: string;
}

function buildToc(markdown: string): TocItem[] {
  const items: TocItem[] = [];
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (match) items.push({ id: `manual-${items.length}`, title: match[1] });
  }
  return items;
}

function renderHtml(markdown: string): string {
  const html = marked.parse(markdown) as string;
  let index = 0;
  return html.replace(/<h2(\s[^>]*)?>/g, (match) => {
    const id = `manual-${index}`;
    index += 1;
    return `<h2 id="${id}">`;
  });
}

export function ManualPage() {
  const { navigate } = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const toc = useMemo(() => buildToc(MANUAL), []);
  const html = useMemo(() => renderHtml(MANUAL), []);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: 0 });
  }, []);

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
    } else if (href.startsWith('#')) {
      event.preventDefault();
      const id = href.slice(1);
      const node = document.getElementById(id);
      node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (href.startsWith('http')) {
      event.preventDefault();
      void window.codeverse?.openExternal(href);
    }
  };

  return (
    <div className="page page--manual">
      <PageHeader
        kicker="USER GUIDE / 使用说明"
        title="使用说明书"
        description="从安装、界面、算法库、代码调试到题库与设置的完整操作手册。内容随版本打包，离线可读。"
        actions={
          <>
            <NeonButton onClick={() => navigate({ name: 'editor' })}>打开编辑器</NeonButton>
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'handbook' })}>
              学习手册
            </NeonButton>
          </>
        }
      />

      {html ? (
        <div className="manual-layout">
          <aside className="manual-toc">
            <div className="manual-toc__title">目录</div>
            <ol>
              {toc.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' })}>
                    {item.title}
                  </button>
                </li>
              ))}
            </ol>
          </aside>
          <div className="manual-body" ref={containerRef}>
            <div className="handbook-md" onClick={onArticleClick} dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      ) : (
        <EmptyState
          icon="⟡"
          title="说明书正在打包"
          description="使用说明正文位于仓库 docs/USER-GUIDE.md，构建时会内联到应用内。"
          action={<NeonButton onClick={() => navigate({ name: 'handbook' })}>先看学习手册</NeonButton>}
        />
      )}
    </div>
  );
}
