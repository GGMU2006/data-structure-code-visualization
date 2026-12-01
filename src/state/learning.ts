/** 学习进度：题库掌握标记与手册阅读进度（本地持久化）。 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LearningState {
  mastered: Record<string, boolean>;
  handbookRead: Record<string, boolean>;
  toggleMastered(problemId: string): void;
  setMastered(problemId: string, value: boolean): void;
  markHandbook(slug: string): void;
  resetLearning(): void;
}

export const useLearning = create<LearningState>()(
  persist(
    (set) => ({
      mastered: {},
      handbookRead: {},
      toggleMastered: (problemId) =>
        set((state) => ({ mastered: { ...state.mastered, [problemId]: !state.mastered[problemId] } })),
      setMastered: (problemId, value) =>
        set((state) => ({ mastered: { ...state.mastered, [problemId]: value } })),
      markHandbook: (slug) =>
        set((state) => ({ handbookRead: { ...state.handbookRead, [slug]: true } })),
      resetLearning: () => set({ mastered: {}, handbookRead: {} }),
    }),
    { name: 'codeverse:learning', version: 1 },
  ),
);
