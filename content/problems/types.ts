/** OJ 题库：只保存原创摘要、样例与外链，不复制平台题面。 */

export type Platform = 'leetcode' | 'luogu' | 'nowcoder';

export interface ProblemSample {
  input: string;
  output: string;
  explain?: string;
}

export interface ProblemEntry {
  /** 形如 lc-70 / lg-p1048 */
  id: string;
  platform: Platform;
  /** 平台题号，如 70、P1048 */
  pid: string;
  title: string;
  difficulty: 1 | 2 | 3;
  tags: string[];
  url: string;
  /** 原创中文摘要（1–3 句） */
  summary: string;
  samples: ProblemSample[];
  /** 对应算法 id */
  relatedAlgorithms: string[];
}

export const PLATFORM_NAMES: Record<Platform, string> = {
  leetcode: 'LeetCode',
  luogu: '洛谷',
  nowcoder: '牛客',
};
