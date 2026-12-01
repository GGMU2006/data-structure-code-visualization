/** 算法 ↔ OJ 题目双向关联：合并 meta.oj 与题库里的 relatedAlgorithms。 */

import type { AlgorithmMeta } from '../catalog/types';
import { PROBLEMS, PROBLEM_MAP } from './index';
import type { ProblemEntry } from './types';

export function problemsForAlgorithm(meta: AlgorithmMeta | undefined): ProblemEntry[] {
  if (!meta) return [];
  const ids = new Set<string>(meta.oj);
  for (const problem of PROBLEMS) {
    if (problem.relatedAlgorithms.includes(meta.id)) ids.add(problem.id);
  }
  return [...ids].map((id) => PROBLEM_MAP.get(id)).filter((problem): problem is ProblemEntry => Boolean(problem));
}

/** 题目对应的算法（可能多个），按题库声明顺序。 */
export function algorithmsForProblem(problem: ProblemEntry): string[] {
  return problem.relatedAlgorithms;
}

export function problemDifficultyLabel(level: 1 | 2 | 3): string {
  return level === 1 ? '简单' : level === 2 ? '中等' : '困难';
}
