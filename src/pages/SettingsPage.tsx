import { useEffect, useState } from 'react';
import { THEMES, useSettings } from '@/state/settings';
import { useRouter } from '@/app/router';
import { Field, NeonButton, PageHeader, Panel, Toggle } from '@/components/ui';
import type { AppInfo } from '@/types/global';

export function SettingsPage() {
  const { navigate } = useRouter();
  const settings = useSettings();
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    let alive = true;
    window.codeverse?.appInfo().then((value) => {
      if (alive) setInfo(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    settings.resetAll();
    setConfirmReset(false);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2400);
  };

  return (
    <div className="page">
      <PageHeader
        kicker="SETTINGS / 控制台"
        title="设置"
        description="外观、播放与数据设置全部保存在本地，不联网、不上传。"
      />

      <div className="settings-grid">
        <Panel title="外观主题" subtitle="五套配色：深空 / 霓虹 / 矩阵 / 浅色 / 赛博朋克">
          <div className="theme-cards">
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={`theme-card theme-card--${theme.id}${settings.theme === theme.id ? ' is-active' : ''}`}
                onClick={() => settings.setTheme(theme.id)}
              >
                <span className="theme-card__preview" aria-hidden>
                  <span className="theme-card__bar" />
                  <span className="theme-card__bar" />
                  <span className="theme-card__bar" />
                </span>
                <span className="theme-card__name">{theme.name}</span>
                <span className="theme-card__hint">{theme.hint}</span>
              </button>
            ))}
          </div>
          <Field label="界面字号" hint={`${settings.fontSize}px`}>
            <input
              type="range"
              min={12}
              max={17}
              step={1}
              value={settings.fontSize}
              onChange={(event) => settings.setFontSize(Number(event.target.value))}
            />
          </Field>
          <Field label="减少动效" hint="关闭星野与过渡动画，适合长时间阅读">
            <Toggle checked={settings.reducedMotion} onChange={settings.setReducedMotion} label="减少动效" />
          </Field>
        </Panel>

        <Panel title="播放与执行" subtitle="算法库与编辑器共用">
          <Field label="默认播放速度" hint={`${settings.playbackSpeed.toFixed(2)}×`}>
            <input
              type="range"
              min={0.25}
              max={4}
              step={0.25}
              value={settings.playbackSpeed}
              onChange={(event) => settings.setPlaybackSpeed(Number(event.target.value))}
            />
          </Field>
          <Field label="跳过无变化步骤" hint="把连续相同画面的步骤折叠，专注关键变化">
            <Toggle checked={settings.skipNoChange} onChange={settings.setSkipNoChange} label="跳过无变化步骤" />
          </Field>
          <div className="engine-status">
            <div className="engine-status__row">
              <span>引擎宿主</span>
              <span className="dot dot--warn" /> 接入中
            </div>
            <div className="engine-status__row">
              <span>Python 运行时</span>
              <span className={`dot ${info?.pythonReady ? 'dot--ok' : 'dot--warn'}`} />
              {info?.pythonReady ? '已就绪' : '未下载（pnpm fetch:python）'}
            </div>
            <div className="engine-status__row">
              <span>C++ 编译器</span>
              <span className={`dot ${info?.cxxReady ? 'dot--ok' : 'dot--warn'}`} />
              {info?.cxxReady ? 'g++ 已就绪（语法检查/编译运行）' : '未检测到 g++（动画仍可用）'}
            </div>
            <div className="engine-status__row">
              <span>Electron</span>
              <span className="mono dim">{info?.electron ?? '—'}</span>
            </div>
            <div className="engine-status__row">
              <span>版本</span>
              <span className="mono dim">{info?.version ?? '0.1.0'}</span>
            </div>
          </div>
        </Panel>

        <Panel title="本地数据" subtitle="不联网，全部保存在这台电脑上">
          <p className="prose prose--sm">
            设置、工程与学习进度保存在本地存储中。清除后需要重新选择主题与字号，但不会影响算法内容。
          </p>
          <div className="row">
            <NeonButton variant={confirmReset ? 'danger' : 'quiet'} onClick={reset}>
              {confirmReset ? '再次点击确认清除' : '清除本地设置'}
            </NeonButton>
            {resetDone && <span className="ok-text">已清除并恢复默认</span>}
          </div>
        </Panel>

        <Panel title="快捷键" subtitle="效率优先">
          <ul className="shortcut-list">
            <li>
              <span>命令面板</span>
              <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">K</kbd>
            </li>
            <li>
              <span>播放 / 暂停（播放器内）</span>
              <kbd className="kbd">Space</kbd>
            </li>
            <li>
              <span>单步前进 / 后退</span>
              <kbd className="kbd">→</kbd> <kbd className="kbd">←</kbd>
            </li>
            <li>
              <span>编辑器补全</span>
              <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">Space</kbd>
            </li>
            <li>
              <span>编辑器调试</span>
              <kbd className="kbd">F5</kbd> <kbd className="kbd">F10</kbd> <kbd className="kbd">F11</kbd>
            </li>
          </ul>
        </Panel>

        <Panel title="使用说明" subtitle="完整操作手册">
          <p className="prose prose--sm">从安装、界面导览、算法库、代码调试到题库与设置的完整说明，离线可读。</p>
          <NeonButton onClick={() => navigate({ name: 'manual' })}>打开使用说明书</NeonButton>
        </Panel>
      </div>
    </div>
  );
}
