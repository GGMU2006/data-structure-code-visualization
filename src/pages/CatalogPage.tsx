import { useMemo, useState } from 'react';
import { useRouter } from '@/app/router';
import { CATEGORIES, CATEGORY_MAP } from '@content/catalog/categories';
import { algorithmsOf, countByCategory } from '@content/catalog/registry';
import type { AlgorithmMeta, CategoryId } from '@content/catalog/types';
import { Chip, EmptyState, NeonButton, PageHeader, SearchInput } from '@/components/ui';

const DIFFICULTY = ['', '入门', '进阶', '挑战'];

function AlgorithmCard({ meta }: { meta: AlgorithmMeta }) {
  const { navigate } = useRouter();
  return (
    <button type="button" className="algo-card" onClick={() => navigate({ name: 'algorithm', id: meta.id })}>
      <div className="algo-card__head">
        <span className="algo-card__title">{meta.title}</span>
        <span className="algo-card__diff">{DIFFICULTY[meta.difficulty]}</span>
      </div>
      <p className="algo-card__sub">{meta.subtitle}</p>
      <div className="algo-card__tags">
        {meta.tags.slice(0, 3).map((tag) => (
          <Chip key={tag} tone="slate">
            {tag}
          </Chip>
        ))}
      </div>
      <div className="algo-card__foot">
        <span className="mono">{meta.complexity.time}</span>
        {meta.oj.length > 0 && <span className="algo-card__oj">OJ ×{meta.oj.length}</span>}
      </div>
    </button>
  );
}

export function CatalogPage({ category }: { category?: CategoryId }) {
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const counts = countByCategory();
  const plannedTotal = CATEGORIES.reduce((sum, item) => sum + item.planned, 0);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = category ? algorithmsOf(category) : CATEGORIES.flatMap((item) => algorithmsOf(item.id));
    if (!q) return source;
    return source.filter((meta) =>
      `${meta.title} ${meta.subtitle} ${meta.tags.join(' ')} ${meta.id}`.toLowerCase().includes(q),
    );
  }, [category, query]);

  const selected = category ? CATEGORY_MAP.get(category) : undefined;

  return (
    <div className="page">
      <PageHeader
        kicker="ALGORITHM LIBRARY / 算法库"
        title={selected ? selected.name : '算法库'}
        description={
          selected
            ? selected.description
            : `${plannedTotal} 条算法的交互动画：真实 C 代码、逐行讲解、可编辑输入与 OJ 关联。`
        }
        actions={
          <>
            <NeonButton onClick={() => navigate({ name: 'editor' })}>自己写代码</NeonButton>
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'problems' })}>
              OJ 题库
            </NeonButton>
          </>
        }
      />

      <div className="catalog-toolbar">
        <div className="catalog-filters">
          <button
            type="button"
            className={`filter-pill${!category ? ' is-active' : ''}`}
            onClick={() => navigate({ name: 'catalog' })}
          >
            全部
            <span className="filter-pill__count">{plannedTotal}</span>
          </button>
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`filter-pill filter-pill--${item.accent}${category === item.id ? ' is-active' : ''}`}
              onClick={() => navigate({ name: 'catalog', category: item.id })}
            >
              {item.name}
              <span className="filter-pill__count">{counts.get(item.id) ?? 0}</span>
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="搜索算法 / 标签…" />
      </div>

      {list.length > 0 ? (
        <div className="algo-grid">
          {list.map((meta) => (
            <AlgorithmCard key={meta.id} meta={meta} />
          ))}
        </div>
      ) : query.trim() ? (
        <EmptyState title="没有匹配的算法" description="试试其它关键词，或清空搜索条件。" />
      ) : (
        <div className="catalog-planned">
          <div className="notice">
            <span className="notice__icon" aria-hidden>
              ◈
            </span>
            <div>
              <strong>内容注入中</strong>
              <p>
                算法 C 源码与讲解正在按分类批次接入，解释器与渲染器完成后即可播放。当前显示各板块的规划规模。
              </p>
            </div>
          </div>
          <div className="category-grid">
            {CATEGORIES.filter((item) => !category || item.id === category).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`category-card category-card--${item.accent}`}
                onClick={() => navigate({ name: 'catalog', category: item.id })}
              >
                <div className="category-card__head">
                  <span className="category-card__name">{item.name}</span>
                  <span className="category-card__count">{item.planned}</span>
                </div>
                <span className="category-card__en">{item.en}</span>
                <p className="category-card__desc">{item.description}</p>
                <div className="category-card__bar">
                  <span style={{ width: '6%' }} />
                </div>
                <span className="category-card__hint">规划 {item.planned} 条</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
