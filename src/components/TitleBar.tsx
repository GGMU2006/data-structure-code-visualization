import { useEffect, useState } from 'react';
import { useRouter, routeTitle } from '@/app/router';
import { THEMES, useSettings } from '@/state/settings';

function WindowControls() {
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

  return (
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
  );
}

export function TitleBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { route, back, canBack } = useRouter();
  const theme = useSettings((state) => state.theme);
  const cycleTheme = useSettings((state) => state.cycleTheme);

  return (
    <header className="titlebar">
      <div className="titlebar__brand">
        <span className="brand-mark" aria-hidden>
          ✦
        </span>
        <span className="brand-name">星码</span>
        <span className="brand-sub">CODEVERSE</span>
      </div>
      <div className="titlebar__nav">
        <button type="button" className="ghost-icon" aria-label="返回" disabled={!canBack} onClick={back}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
            <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
        <span className="titlebar__crumb">
          <span className="titlebar__crumb-dim">CODEVERSE /</span> {routeTitle(route)}
        </span>
      </div>
      <div className="titlebar__drag" />
      <button type="button" className="palette-trigger" onClick={onOpenPalette} title="命令面板（Ctrl+K）">
        <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden>
          <circle cx="7" cy="7" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M10.4 10.4L14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <span>搜索算法 / 命令</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button type="button" className="theme-trigger" onClick={cycleTheme} title="切换主题">
        <span className="theme-dot" data-theme={theme} />
        <span>{THEMES.find((item) => item.id === theme)?.name ?? '主题'}</span>
      </button>
      <WindowControls />
    </header>
  );
}
