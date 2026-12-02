import type { ReactNode } from 'react';
import { useRouter, type Route } from '@/app/router';
import { recallRoute, type NavSection } from '@/app/navMemory';

interface NavItem {
  key: string;
  label: string;
  title: string;
  route: Route;
  match: (route: Route) => boolean;
  icon: ReactNode;
}

const item = (path: string) => (
  <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

const ITEMS: NavItem[] = [
  {
    key: 'home',
    label: '总览',
    title: '总览',
    route: { name: 'home' },
    match: (route) => route.name === 'home',
    icon: item('M3 9.5L10 3l7 6.5V17H3V9.5z'),
  },
  {
    key: 'catalog',
    label: '算法库',
    title: '算法库',
    route: { name: 'catalog' },
    match: (route) => route.name === 'catalog' || route.name === 'algorithm',
    icon: item('M4 4h5v5H4zM11 4h5v5h-5zM4 11h5v5H4zM11 11h5v5h-5z'),
  },
  {
    key: 'editor',
    label: '编辑器',
    title: '代码转动画编辑器',
    route: { name: 'editor' },
    match: (route) => route.name === 'editor',
    icon: item('M7 5L3 10l4 5M13 5l4 5-4 5'),
  },
  {
    key: 'problems',
    label: '题库',
    title: 'OJ 题库',
    route: { name: 'problems' },
    match: (route) => route.name === 'problems',
    icon: item('M5 3h10v14l-5-3-5 3V3z'),
  },
  {
    key: 'concepts',
    label: '知识点',
    title: '纯知识点动画',
    route: { name: 'concepts' },
    match: (route) => route.name === 'concepts' || route.name === 'concept',
    icon: item('M4 4h5v12H4zM11 4h5v12h-5zM6.5 7h.1M13.5 7h.1'),
  },
  {
    key: 'knowledge',
    label: '图谱',
    title: '讲义知识图谱',
    route: { name: 'knowledge' },
    match: (route) => route.name === 'knowledge',
    icon: item('M5 5a2 2 0 100 4 2 2 0 000-4zM15 11a2 2 0 100 4 2 2 0 000-4zM5 13a2 2 0 100 4 2 2 0 000-4zM6.8 6.8l6.4 5M6.8 13.2l6.4-3.4'),
  },
  {
    key: 'handbook',
    label: '手册',
    title: '学习手册',
    route: { name: 'handbook' },
    match: (route) => route.name === 'handbook',
    icon: item('M4 3h12v14H4zM7 7h6M7 10h6M7 13h4'),
  },
];

const MEMORY_SECTIONS = new Set<string>(['catalog', 'editor', 'problems', 'concepts', 'knowledge', 'handbook']);

export function NavRail() {
  const { route, navigate } = useRouter();
  return (
    <nav className="navrail" aria-label="主导航">
      <div className="navrail__items">
        {ITEMS.map((nav) => {
          const active = nav.match(route);
          return (
            <button
              key={nav.key}
              type="button"
              className={`navrail__item${active ? ' is-active' : ''}`}
              title={nav.title}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (active) {
                  navigate(nav.route);
                  return;
                }
                navigate(MEMORY_SECTIONS.has(nav.key) ? recallRoute(nav.key as NavSection, nav.route) : nav.route);
              }}
            >
              {nav.icon}
              <span>{nav.label}</span>
            </button>
          );
        })}
      </div>
      <div className="navrail__items navrail__items--bottom">
        <button
          type="button"
          className={`navrail__item${route.name === 'manual' ? ' is-active' : ''}`}
          title="使用说明"
          onClick={() => navigate({ name: 'manual' })}
        >
          {item('M5 4h10v3H5zM5 9h7v3H5zM5 14h10v3H5z')}
          <span>说明</span>
        </button>
        <button
          type="button"
          className={`navrail__item${route.name === 'settings' ? ' is-active' : ''}`}
          title="设置"
          onClick={() => navigate({ name: 'settings' })}
        >
          {item('M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM10 2v2M10 16v2M2 10h2M16 10h2')}
          <span>设置</span>
        </button>
        <button
          type="button"
          className={`navrail__item${route.name === 'about' ? ' is-active' : ''}`}
          title="关于"
          onClick={() => navigate({ name: 'about' })}
        >
          {item('M10 3a7 7 0 100 14 7 7 0 000-14zM10 9v5M10 6.4v.2')}
          <span>关于</span>
        </button>
      </div>
    </nav>
  );
}
