import type { Route } from '@/app/router';

const KEY = 'codeverse:nav-memory';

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
    const parsed = JSON.parse(raw) as Partial<Record<Section, Route>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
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
