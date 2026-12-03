import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeId = 'deepspace' | 'neon' | 'matrix' | 'light' | 'cyberpunk';

export const THEMES: Array<{ id: ThemeId; name: string; hint: string }> = [
  { id: 'deepspace', name: '深空', hint: '青色 HUD · 默认' },
  { id: 'neon', name: '霓虹', hint: '品红/冰蓝 · 高对比' },
  { id: 'matrix', name: '矩阵', hint: '终端绿 · 低刺激' },
  { id: 'light', name: '浅色', hint: '纸白/青蓝 · 日间护眼' },
  { id: 'cyberpunk', name: '赛博朋克', hint: '强尼黄/红蓝故障 · Relic 纹路' },
];

interface SettingsState {
  theme: ThemeId;
  reducedMotion: boolean;
  fontSize: number;
  playbackSpeed: number;
  skipNoChange: boolean;
  onboardingDone: boolean;
  /** 算法详情页：代码区占左右分栏的比例（0.3–0.75） */
  codeVizSplit: number;
  /** 编辑器页：编辑区与可视化区的比例 */
  editorSplit: number;
  /** 可视化缩放（0.8–2） */
  vizZoom: number;
  setTheme(theme: ThemeId): void;
  cycleTheme(): void;
  setReducedMotion(value: boolean): void;
  setFontSize(value: number): void;
  setPlaybackSpeed(value: number): void;
  setSkipNoChange(value: boolean): void;
  setCodeVizSplit(value: number): void;
  setEditorSplit(value: number): void;
  setVizZoom(value: number): void;
  finishOnboarding(): void;
  resetAll(): void;
}

const DEFAULTS = {
  theme: 'deepspace' as ThemeId,
  reducedMotion: false,
  fontSize: 14,
  playbackSpeed: 1,
  skipNoChange: true,
  onboardingDone: false,
  codeVizSplit: 0.54,
  editorSplit: 0.56,
  vizZoom: 1,
};

function clampSplit(value: number): number {
  if (!Number.isFinite(value)) return 0.54;
  return Math.min(0.78, Math.max(0.3, value));
}

export const useSettings = create<SettingsState>()(  persist(
    (set, get) => ({
      ...DEFAULTS,
      setTheme: (theme) => set({ theme }),
      cycleTheme: () => {
        const order = THEMES.map((theme) => theme.id);
        const index = order.indexOf(get().theme);
        set({ theme: order[(index + 1) % order.length] });
      },
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setFontSize: (fontSize) => set({ fontSize }),
      setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
      setSkipNoChange: (skipNoChange) => set({ skipNoChange }),
      setCodeVizSplit: (codeVizSplit) => set({ codeVizSplit: clampSplit(codeVizSplit) }),
      setEditorSplit: (editorSplit) => set({ editorSplit: clampSplit(editorSplit) }),
      setVizZoom: (vizZoom) => set({ vizZoom: Math.min(4, Math.max(0.1, vizZoom)) }),
      finishOnboarding: () => set({ onboardingDone: true }),
      resetAll: () => set({ ...DEFAULTS }),
    }),
    {
      name: 'codeverse:settings',
      version: 1,
    },
  ),
);
