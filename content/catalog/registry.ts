import type { AlgorithmMeta, CategoryId } from './types';
import { CATEGORIES } from './categories';

/**
 * 通过 Vite 的 import.meta.glob 在构建期收集全部算法元数据。
 * 每个算法目录：`content/algorithms/<category>/<slug>/meta.ts`（内部用 `?raw` 导入 C 源码）。
 */
const modules = import.meta.glob<{ default: AlgorithmMeta }>('../algorithms/**/meta.ts', { eager: true });

/** 每个算法目录可选的 explain.md：面向初学者的详细思路。 */
const explainModules = import.meta.glob<string>('../algorithms/**/explain.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const EXPLAINS = new Map<string, string>();
for (const [path, content] of Object.entries(explainModules)) {
  const id = path.replace(/^\.\.\/algorithms\//, '').replace(/\/explain\.md$/, '');
  EXPLAINS.set(id, content);
}

const all: AlgorithmMeta[] = [];
for (const mod of Object.values(modules)) {
  if (!mod?.default) continue;
  const meta = mod.default;
  all.push({ ...meta, beginner: meta.beginner ?? EXPLAINS.get(meta.id) });
}

const ORDER = new Map(CATEGORIES.map((category, index) => [category.id, index]));

export const ALGORITHMS: AlgorithmMeta[] = all
  .filter((meta) => meta.status === 'ready')
  .sort((a, b) => {
    const oa = ORDER.get(a.category) ?? 99;
    const ob = ORDER.get(b.category) ?? 99;
    if (oa !== ob) return oa - ob;
    return a.title.localeCompare(b.title, 'zh-Hans-CN');
  });

export const ALGORITHM_MAP = new Map(ALGORITHMS.map((meta) => [meta.id, meta]));

export function getAlgorithm(id: string): AlgorithmMeta | undefined {
  return ALGORITHM_MAP.get(id);
}

export function algorithmsOf(category: CategoryId): AlgorithmMeta[] {
  return ALGORITHMS.filter((meta) => meta.category === category);
}

export function countByCategory(): Map<CategoryId, number> {
  const counts = new Map<CategoryId, number>();
  for (const category of CATEGORIES) counts.set(category.id, 0);
  for (const meta of ALGORITHMS) counts.set(meta.category, (counts.get(meta.category) ?? 0) + 1);
  return counts;
}
