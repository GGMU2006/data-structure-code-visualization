import type { Route } from '@/app/router';
import { ALGORITHM_MAP } from '@content/catalog/registry';
import { CATEGORY_MAP } from '@content/catalog/categories';
import { CONCEPT_MAP } from '@content/concepts/index';
import { LECTURE_MAP } from '@content/lectures/index';

const KEY = 'codeverse:nav-memory';
const VALID_SECTIONS: Section[] = ['catalog', 'editor', 'problems', 'concepts', 'knowledge', 'handbook'];

type Section = 'catalog' | 'editor' | 'problems' | 'concepts' | 'knowledge' | 'handbook';

function sectionOf(route: Route): Section | null {
  switch (route.name) {
    case 'catalog':
    case 'algorithm':
      return 'catalog';
    case 'editor':
      return 'editor';
    case 'problems':
      return 'problems';
    case 'concepts':
    case 'concept':
      return 'concepts';
    case 'knowledge':
      return 'knowledge';
    case 'handbook':
      return 'handbook';
    default:
      return null;
  }
}

function readMemory(): Partial<Record<Section, Route>> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const source = parsed as Record<string, unknown>;
    const memory: Partial<Record<Section, Route>> = {};
    for (const section of VALID_SECTIONS) {
      const route = sanitizeRoute(section, source[section]);
      if (route) memory[section] = route;
    }
    return memory;
  } catch {
    return {};
  }
}

function sanitizeRoute(section: Section, value: unknown): Route | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const route = value as Record<string, unknown>;
  if (section === 'editor') return { name: 'editor' };
  if (section === 'catalog') {
    if (route.name === 'algorithm' && typeof route.id === 'string' && ALGORITHM_MAP.has(route.id)) {
      return { name: 'algorithm', id: route.id };
    }
    if (route.name === 'catalog') {
      const category = typeof route.category === 'string' && CATEGORY_MAP.has(route.category as never) ? (route.category as never) : undefined;
      return { name: 'catalog', category };
    }
    return undefined;
  }
  if (section === 'problems' && route.name === 'problems') {
    return {
      name: 'problems',
      tag: typeof route.tag === 'string' ? route.tag : undefined,
      focus: typeof route.focus === 'string' ? route.focus : undefined,
    };
  }
  if (section === 'concepts') {
    if (route.name === 'concept' && typeof route.id === 'string' && CONCEPT_MAP.has(route.id)) {
      return { name: 'concept', id: route.id };
    }
    if (route.name === 'concepts') return { name: 'concepts' };
    return undefined;
  }
  if (section === 'knowledge' && route.name === 'knowledge') {
    return {
      name: 'knowledge',
      lecture: typeof route.lecture === 'string' && LECTURE_MAP.has(route.lecture) ? route.lecture : undefined,
      theory: route.theory === true,
      read: route.read === true,
    };
  }
  if (section === 'handbook' && route.name === 'handbook') {
    return { name: 'handbook', slug: typeof route.slug === 'string' ? route.slug : undefined };
  }
  return undefined;
}

/** 记录每个功能区最后停留的具体页面（算法详情、题库筛选、讲义等）。 */
export function rememberRoute(route: Route): void {
  const section = sectionOf(route);
  if (!section) return;
  // 编辑器工程本身已持久化，不要记住 ?algo=，否则切回来会覆盖用户自己的工程
  const stored: Route = section === 'editor' ? { name: 'editor' } : route;
  try {
    const memory = readMemory();
    memory[section] = stored;
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // 隐私模式写入失败不影响导航
  }
}

/** 点击导航栏时恢复到该功能区上次的页面；没有记录则用默认入口。 */
export function recallRoute(section: Section, fallback: Route): Route {
  const stored = readMemory()[section];
  if (!stored) return fallback;
  if (section === 'catalog' && stored.name !== 'catalog' && stored.name !== 'algorithm') return fallback;
  if (section === 'editor') return { name: 'editor' };
  if (section === 'problems' && stored.name !== 'problems') return fallback;
  if (section === 'concepts' && stored.name !== 'concepts' && stored.name !== 'concept') return fallback;
  if (section === 'knowledge' && stored.name !== 'knowledge') return fallback;
  if (section === 'handbook' && stored.name !== 'handbook') return fallback;
  return stored;
}

export type { Section as NavSection };
