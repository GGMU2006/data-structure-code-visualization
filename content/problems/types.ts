/** OJ 题库：只保存原创摘要、样例与外链，不复制平台题面。 */

export type Platform = 'leetcode' | 'luogu' | 'nowcoder' | 'ecnu';

export interface ProblemSample {
  input: string;
  output: string;
  explain?: string;
  /** 可直接交给关联算法 stdin 的输入；与原题展示文本可能不同（例如参数顺序）。 */
  animationInput?: string;
  /** 动画输入实际运行后的输出，未填时由测试补齐/校验。 */
  animationOutput?: string;
}

export interface ProblemSolution {
  /** 可运行的 C++17 参考代码；题库详情逐行展示。 */
  code: string;
  notes?: Array<{ line: number; text: string; key?: boolean }>;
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
  /** 没有专属算法动画时的参考代码与逐行阅读材料。 */
  solution?: ProblemSolution;
}

export const PLATFORM_NAMES: Record<Platform, string> = {
  leetcode: 'LeetCode',
  luogu: '洛谷',
  nowcoder: '牛客',
  ecnu: 'ECNU OJ',
};
