import { useMemo, useState } from 'react';
import { useRouter } from '@/app/router';
import { CATEGORIES, CATEGORY_MAP } from '@content/catalog/categories';
import { algorithmsOf, countByCategory } from '@content/catalog/registry';
import { problemsForAlgorithm } from '@content/problems/links';
import { PLANNED } from '@content/catalog/plan';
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
        {problemsForAlgorithm(meta).length > 0 && (
          <span className="algo-card__oj">OJ ×{problemsForAlgorithm(meta).length}</span>
        )}
      </div>
    </button>
  );
}

export function CatalogPage({ category }: { category?: CategoryId }) {
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const counts = countByCategory();
  const plannedTotal = CATEGORIES.reduce((sum, item) => sum + item.planned, 0);

  const search = query.trim().toLowerCase();

  const list = useMemo(() => {
    const source = category ? algorithmsOf(category) : CATEGORIES.flatMap((item) => algorithmsOf(item.id));
    if (!search) return source;
    return source.filter((meta) =>
      `${meta.title} ${meta.subtitle} ${meta.tags.join(' ')} ${meta.id}`.toLowerCase().includes(search),
    );
  }, [category, search]);

  const planned = useMemo(() => {
    const readyIds = new Set(list.map((meta) => meta.id));
    return PLANNED.filter((item) => {
      if (category && item.category !== category) return false;
      if (readyIds.has(item.id)) return false;
      if (!search) return true;
      return `${item.title} ${item.tags?.join(' ') ?? ''} ${item.id}`.toLowerCase().includes(search);
    });
  }, [category, list, search]);

  const selected = category ? CATEGORY_MAP.get(category) : undefined;
  const readyTotal = CATEGORIES.reduce((sum, item) => sum + (counts.get(item.id) ?? 0), 0);

  return (
    <div className="page">
      <PageHeader
        kicker="ALGORITHM LIBRARY / 算法库"
        title={selected ? selected.name : '算法库'}
        description={
          selected
            ? selected.description
            : `${plannedTotal} 条算法的交互动画：真实 C++ 代码、逐行讲解、可编辑输入与 OJ 关联。`
        }
        actions={
          <>
            <Chip tone="cyan">
              已上线 {readyTotal} / {plannedTotal}
            </Chip>
            <NeonButton onClick={() => navigate({ name: 'editor' })}>自己写代码</NeonButton>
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
              <span className="filter-pill__count">
                {counts.get(item.id) ?? 0}/{item.planned}
              </span>
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="搜索算法 / 标签…" />
      </div>

      {list.length > 0 && (
        <div className="algo-grid">
          {list.map((meta) => (
            <AlgorithmCard key={meta.id} meta={meta} />
          ))}
        </div>
      )}

      {planned.length > 0 && (
        <section className="planned-section">
          <div className="planned-section__head">
            <h2 className="section-title">建设中</h2>
            <span className="section-sub">
              {planned.length} 条 · 内容按分类批次注入
            </span>
          </div>
          <div className="algo-grid">
            {planned.map((item) => (
              <div key={item.id} className="algo-card algo-card--planned">
                <div className="algo-card__head">
                  <span className="algo-card__title">{item.title}</span>
                  <span className="algo-card__diff">{DIFFICULTY[item.difficulty]}</span>
                </div>
                <div className="algo-card__tags">
                  {(item.tags ?? []).slice(0, 3).map((tag) => (
                    <Chip key={tag} tone="slate">
                      {tag}
                    </Chip>
                  ))}
                </div>
                <div className="algo-card__foot">
                  <span className="mono dim">{item.id}</span>
                  <span className="chip chip--amber">建设中</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {list.length === 0 && planned.length === 0 && (
        <EmptyState
          title={search ? '没有匹配的算法' : '这个分类还在建设'}
          description={search ? '试试其它关键词，或清空搜索条件。' : '内容会随分类批次上线，先看看其它板块。'}
          action={<NeonButton onClick={() => navigate({ name: 'catalog' })}>查看全部</NeonButton>}
        />
      )}
    </div>
  );
}
