import { useEffect, useState } from 'react';

const categories = [
  { key: 'linear', name: '线性表', count: 12, tone: 'cyan' },
  { key: 'stack', name: '栈与队列', count: 9, tone: 'violet' },
  { key: 'string', name: '数组与串', count: 7, tone: 'cyan' },
  { key: 'tree', name: '树结构', count: 10, tone: 'violet' },
  { key: 'graph', name: '图结构', count: 12, tone: 'cyan' },
  { key: 'search', name: '查找', count: 4, tone: 'violet' },
  { key: 'sort', name: '排序', count: 9, tone: 'cyan' },
  { key: 'dp', name: '动态规划', count: 12, tone: 'amber' },
  { key: 'greedy', name: '贪心', count: 8, tone: 'amber' },
  { key: 'backtracking', name: '回溯', count: 4, tone: 'amber' },
  { key: 'advanced', name: '进阶', count: 3, tone: 'amber' },
];

function useWindowMaximized(): boolean {
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    let alive = true;
    window.codeverse?.isMaximized().then((value) => {
      if (alive) setMaximized(value);
    });
    const off = window.codeverse?.onMaximizedChange(setMaximized);
    return () => {
      alive = false;
      off?.();
    };
  }, []);
  return maximized;
}

function TitleBar() {
  const maximized = useWindowMaximized();
  return (
    <header className="titlebar">
      <div className="titlebar__brand">
        <span className="brand-mark" aria-hidden>
          ✦
        </span>
        <span className="brand-name">星码</span>
        <span className="brand-sub">CODEVERSE</span>
        <span className="titlebar__badge">FREE · 离线</span>
      </div>
      <div className="titlebar__drag" />
      <div className="titlebar__actions">
        <button type="button" className="win-btn" aria-label="最小化" onClick={() => window.codeverse?.minimize()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            <path d="M2 5h6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          className="win-btn"
          aria-label={maximized ? '还原' : '最大化'}
          onClick={() => window.codeverse?.toggleMaximize()}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            {maximized ? (
              <path d="M3 3h4v4H3z" fill="none" stroke="currentColor" strokeWidth="1.1" />
            ) : (
              <rect x="2.5" y="2.5" width="5" height="5" fill="none" stroke="currentColor" strokeWidth="1.1" />
            )}
          </svg>
        </button>
        <button type="button" className="win-btn win-btn--danger" aria-label="关闭" onClick={() => window.codeverse?.close()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <div className="shell">
      <div className="sky" aria-hidden />
      <div className="grid-floor" aria-hidden />
      <TitleBar />
      <main className="landing">
        <section className="hero">
          <div className="hero__kicker">
            <span className="dot" /> 数据结构与算法 · 可视化实验舱
          </div>
          <h1 className="hero__title">
            把代码，
            <br />
            变成<span className="glow">看得见的运行</span>。
          </h1>
          <p className="hero__desc">
            90 条算法交互动画、C/C++ 与 Python 代码转动画、动态规划与贪心 OJ 专题。全部离线运行，永久免费，无账号、无广告。
          </p>
          <div className="hero__actions">
            <button type="button" className="btn btn--primary">
              进入算法库
            </button>
            <button type="button" className="btn btn--ghost">
              打开代码编辑器
            </button>
          </div>
          <div className="stats">
            <div className="stat">
              <span className="stat__num">90</span>
              <span className="stat__label">算法动画</span>
            </div>
            <div className="stat">
              <span className="stat__num">27</span>
              <span className="stat__label">DP / 贪心专题</span>
            </div>
            <div className="stat">
              <span className="stat__num">40+</span>
              <span className="stat__label">OJ 题目</span>
            </div>
            <div className="stat">
              <span className="stat__num">0</span>
              <span className="stat__label">元 · 永久免费</span>
            </div>
          </div>
        </section>

        <section className="panel-grid" aria-label="分类概览">
          {categories.map((category) => (
            <article key={category.key} className={`cat-card cat-card--${category.tone}`}>
              <div className="cat-card__head">
                <span className="cat-card__name">{category.name}</span>
                <span className="cat-card__count">{category.count}</span>
              </div>
              <div className="cat-card__bar" />
              <span className="cat-card__hint">阶段 P0 · 脚手架已就绪</span>
            </article>
          ))}
        </section>
      </main>
      <footer className="statusbar">
        <span className="statusbar__item">
          <span className="dot dot--ok" /> 引擎待接入
        </span>
        <span className="statusbar__item">C / C++ · Python</span>
        <span className="statusbar__spacer" />
        <span className="statusbar__item">v0.1.0 · MIT</span>
      </footer>
    </div>
  );
}
