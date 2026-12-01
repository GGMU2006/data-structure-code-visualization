/**
 * 所有分类的用例生成器汇总（按算法 id 索引）。
 */

import type { CaseGen } from './algo-support';
import { GRAPH_SPECS } from './algo-specs-graph';
import { DP_SPECS } from './algo-specs-dp';
import { GREEDY_SPECS } from './algo-specs-greedy';
import { BACKTRACKING_SPECS } from './algo-specs-backtracking';
import { ADVANCED_SPECS } from './algo-specs-advanced';

export const SPECS: Record<string, CaseGen> = {
  ...GRAPH_SPECS,
  ...DP_SPECS,
  ...GREEDY_SPECS,
  ...BACKTRACKING_SPECS,
  ...ADVANCED_SPECS,
};
