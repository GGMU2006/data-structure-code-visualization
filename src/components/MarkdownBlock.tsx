/** 统一的 Markdown 渲染块：支持 algo:/handbook:/http 链接与页内锚点。 */

import { useMemo } from 'react';
import { marked } from 'marked';
import { useRouter } from '@/app/router';

marked.setOptions({ gfm: true, breaks: false });

export function MarkdownBlock({
  markdown,
  className = '',
}: {
  markdown: string;
  className?: string;
}) {
  const { navigate } = useRouter();
  const html = useMemo(() => marked.parse(markdown) as string, [markdown]);

  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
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
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (href.startsWith('http')) {
      event.preventDefault();
      void window.codeverse?.openExternal(href);
    }
  };

  return (
    <div
      className={`handbook-md md-compact ${className}`.trim()}
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
