import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeId = 'deepspace' | 'neon' | 'matrix';

export const THEMES: Array<{ id: ThemeId; name: string; hint: string }> = [
  { id: 'deepspace', name: '深空', hint: '青色 HUD · 默认' },
  { id: 'neon', name: '霓虹', hint: '品红/冰蓝 · 高对比' },
  { id: 'matrix', name: '矩阵', hint: '终端绿 · 低刺激' },
];

interface SettingsState {
  theme: ThemeId;
  reducedMotion: boolean;
  fontSize: number;
  playbackSpeed: number;
  skipNoChange: boolean;
  onboardingDone: boolean;
  setTheme(theme: ThemeId): void;
  cycleTheme(): void;
  setReducedMotion(value: boolean): void;
  setFontSize(value: number): void;
  setPlaybackSpeed(value: number): void;
  setSkipNoChange(value: boolean): void;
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
};

export const useSettings = create<SettingsState>()(
  persist(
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
      finishOnboarding: () => set({ onboardingDone: true }),
      resetAll: () => set({ ...DEFAULTS }),
    }),
    {
      name: 'codeverse:settings',
      version: 1,
    },
  ),
);
