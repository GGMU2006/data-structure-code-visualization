import type { ProblemEntry } from './types';

/** 题库数据在 Phase 6 注入；先保持空数组，页面显示空状态。 */
export const PROBLEMS: ProblemEntry[] = [];

export const PROBLEM_MAP = new Map(PROBLEMS.map((problem) => [problem.id, problem]));
