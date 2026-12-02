import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from '@/app/router';
import { ALGORITHMS } from '@content/catalog/registry';
import { useSettings } from '@/state/settings';

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  hint?: string;
  run: () => void;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { navigate } = useRouter();
  const settings = useSettings();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const nav: PaletteItem[] = [
      { id: 'nav-home', group: '导航', title: '总览', run: () => navigate({ name: 'home' }) },
      { id: 'nav-catalog', group: '导航', title: '算法库', run: () => navigate({ name: 'catalog' }) },
      { id: 'nav-editor', group: '导航', title: '代码转动画编辑器', run: () => navigate({ name: 'editor' }) },
      { id: 'nav-problems', group: '导航', title: 'OJ 题库', run: () => navigate({ name: 'problems' }) },
      { id: 'nav-handbook', group: '导航', title: '学习手册', run: () => navigate({ name: 'handbook' }) },
      { id: 'nav-concepts', group: '导航', title: '知识点动画', run: () => navigate({ name: 'concepts' }) },
      { id: 'nav-knowledge', group: '导航', title: '讲义知识图谱', run: () => navigate({ name: 'knowledge' }) },
      { id: 'nav-manual', group: '导航', title: '使用说明书', run: () => navigate({ name: 'manual' }) },
      { id: 'nav-settings', group: '导航', title: '设置', run: () => navigate({ name: 'settings' }) },
      { id: 'nav-about', group: '导航', title: '关于星码', run: () => navigate({ name: 'about' }) },
      { id: 'nav-playground', group: '导航', title: '播放器演示（开发）', run: () => navigate({ name: 'playground' }) },
    ];
    const algorithms: PaletteItem[] = ALGORITHMS.map((meta) => ({
      id: `algo-${meta.id}`,
      group: '算法',
      title: meta.title,
      subtitle: meta.subtitle,
      hint: meta.tags.slice(0, 2).join(' · '),
      run: () => navigate({ name: 'algorithm', id: meta.id }),
    }));
    const actions: PaletteItem[] = [
      { id: 'act-theme', group: '命令', title: '切换主题', hint: settings.theme, run: settings.cycleTheme },
      {
        id: 'act-motion',
        group: '命令',
        title: settings.reducedMotion ? '开启动效' : '减少动效',
        run: () => settings.setReducedMotion(!settings.reducedMotion),
      },
    ];
    return [...nav, ...algorithms, ...actions];
  }, [navigate, settings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => `${item.title} ${item.subtitle ?? ''} ${item.hint ?? ''}`.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setIndex(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (index >= filtered.length) setIndex(Math.max(0, filtered.length - 1));
  }, [filtered.length, index]);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-palette-index="${index}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  if (!open) return null;

  const commit = (item?: PaletteItem) => {
    const target = item ?? filtered[index];
    if (!target) return;
    target.run();
    onClose();
  };

  const groups = new Map<string, PaletteItem[]>();
  filtered.forEach((item) => {
    const list = groups.get(item.group) ?? [];
    list.push(item);
    groups.set(item.group, list);
  });

  let flatIndex = -1;

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="命令面板" onMouseDown={(event) => event.stopPropagation()}>
        <div className="palette__input">
          <span className="palette__prompt">›</span>
          <input
            ref={inputRef}
            value={query}
            spellCheck={false}
            placeholder="搜索算法、页面或命令…"
            onChange={(event) => {
              setQuery(event.target.value);
              setIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setIndex((value) => Math.min(value + 1, filtered.length - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setIndex((value) => Math.max(value - 1, 0));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                commit();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
              }
            }}
          />
          <kbd className="kbd">ESC</kbd>
        </div>
        <div className="palette__list" ref={listRef}>
          {filtered.length === 0 && <div className="palette__empty">没有匹配结果</div>}
          {[...groups.entries()].map(([group, groupItems]) => (
            <div key={group} className="palette__group">
              <div className="palette__group-title">{group}</div>
              {groupItems.map((item) => {
                flatIndex += 1;
                const active = flatIndex === index;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-palette-index={flatIndex}
                    className={`palette__item${active ? ' is-active' : ''}`}
                    onMouseEnter={() => setIndex(flatIndex)}
                    onClick={() => commit(item)}
                  >
                    <span className="palette__item-main">
                      <span className="palette__item-title">{item.title}</span>
                      {item.subtitle && <span className="palette__item-subtitle">{item.subtitle}</span>}
                    </span>
                    {item.hint && <span className="palette__item-hint">{item.hint}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="palette__foot">
          <span>
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd> 选择
          </span>
          <span>
            <kbd className="kbd">Enter</kbd> 打开
          </span>
          <span>
            <kbd className="kbd">Esc</kbd> 关闭
          </span>
        </div>
      </div>
    </div>
  );
}
