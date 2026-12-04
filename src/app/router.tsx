import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CategoryId } from '@content/catalog/types';
import { CATEGORY_MAP } from '@content/catalog/categories';
import { ALGORITHM_MAP } from '@content/catalog/registry';
import { rememberRoute } from './navMemory';

export type Route =
  | { name: 'home' }
  | { name: 'catalog'; category?: CategoryId }
  | { name: 'algorithm'; id: string; variant?: string; sampleInput?: string; sampleOutput?: string; sampleLabel?: string }
  | { name: 'editor'; algo?: string; variant?: string; template?: string; sampleInput?: string }
  | { name: 'problems'; tag?: string; focus?: string }
  | { name: 'concepts' }
  | { name: 'concept'; id: string }
  | { name: 'knowledge'; lecture?: string; theory?: boolean; read?: boolean; q?: string }
  | { name: 'handbook'; slug?: string }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'manual' }
  | { name: 'playground' }
  | { name: 'g0lab' };

interface RouterValue {
  route: Route;
  navigate: (route: Route) => void;
  replace: (route: Route) => void;
  back: () => void;
  canBack: boolean;
}

const RouterContext = createContext<RouterValue | null>(null);

/** 支持通过 URL 查询参数深链（截图脚本与后续分享都会用到）：?route=catalog&category=sort */
function initialRoute(): Route {
  if (typeof window === 'undefined') return { name: 'home' };
  const params = new URLSearchParams(window.location.search);
  const route = params.get('route');
  switch (route) {
    case 'catalog':
      return { name: 'catalog', category: (params.get('category') as CategoryId | null) ?? undefined };
    case 'algorithm': {
      const id = params.get('id');
      return id ? { name: 'algorithm', id, variant: params.get('variant') ?? undefined } : { name: 'home' };
    }
    case 'editor':
      return { name: 'editor', algo: params.get('algo') ?? undefined, variant: params.get('variant') ?? undefined, template: params.get('template') ?? undefined, sampleInput: params.get('sampleInput') ?? undefined };
    case 'problems':
      return { name: 'problems', tag: params.get('tag') ?? undefined, focus: params.get('focus') ?? undefined };
    case 'concepts':
      return { name: 'concepts' };
    case 'concept': {
      const id = params.get('id');
      return id ? { name: 'concept', id } : { name: 'concepts' };
    }
    case 'knowledge':
      return {
        name: 'knowledge',
        lecture: params.get('lecture') ?? undefined,
        theory: params.get('theory') === '1',
        read: params.get('read') === '1',
        q: params.get('q') ?? undefined,
      };
    case 'handbook':
      return { name: 'handbook', slug: params.get('slug') ?? undefined };
    case 'settings':
      return { name: 'settings' };
    case 'about':
      return { name: 'about' };
    case 'manual':
      return { name: 'manual' };
    case 'playground':
      return { name: 'playground' };
    case 'g0lab':
      return { name: 'g0lab' };
    default:
      return { name: 'home' };
  }
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Route[]>(() => [initialRoute()]);
  const currentRoute = stack[stack.length - 1];

  useEffect(() => {
    rememberRoute(currentRoute);
  }, [currentRoute]);

  const navigate = useCallback((next: Route) => {
    setStack((current) => [...current.slice(-40), next]);
  }, []);

  const back = useCallback(() => {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  }, []);

  const replace = useCallback((next: Route) => {
    setStack((current) => [...current.slice(0, -1), next]);
  }, []);

  const value = useMemo<RouterValue>(
    () => ({ route: currentRoute, navigate, replace, back, canBack: stack.length > 1 }),
    [currentRoute, stack.length, navigate, replace, back],
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error('useRouter 必须在 RouterProvider 内使用');
  return value;
}

export function routeKey(route: Route): string {
  switch (route.name) {
    case 'catalog':
      return `catalog:${route.category ?? 'all'}`;
    case 'algorithm':
      return `algorithm:${route.id}:${route.sampleInput ?? ''}`;
    case 'editor':
      // 编辑器实例不应因 algo/template 参数被消费而重挂载，否则 stdin/工程状态会被重建。
      return 'editor';
    case 'problems':
      return `problems:${route.tag ?? 'all'}:${route.focus ?? ''}`;
    case 'concepts':
      return 'concepts';
    case 'concept':
      return `concept:${route.id}`;
    case 'knowledge':
      return `knowledge:${route.lecture ?? ''}:${route.theory ? '1' : '0'}:${route.read ? '1' : '0'}:${route.q ?? ''}`;
    case 'handbook':
      return `handbook:${route.slug ?? 'index'}`;
    default:
      return route.name;
  }
}

export function routeTitle(route: Route): string {
  switch (route.name) {
    case 'home':
      return '总览';
    case 'catalog':
      return route.category ? (CATEGORY_MAP.get(route.category)?.name ?? '算法库') : '算法库';
    case 'algorithm':
      return ALGORITHM_MAP.get(route.id)?.title ?? '算法';
    case 'editor':
      return '代码转动画';
    case 'problems':
      return 'OJ 题库';
    case 'concepts':
      return '知识点';
    case 'concept':
      return '知识点';
    case 'knowledge':
      return '知识图谱';
    case 'handbook':
      return '学习手册';
    case 'settings':
      return '设置';
    case 'about':
      return '关于';
    case 'manual':
      return '使用说明';
    case 'playground':
      return '播放器演示';
    case 'g0lab':
      return 'G0 图树原型';
    default:
      return '星码';
  }
}
