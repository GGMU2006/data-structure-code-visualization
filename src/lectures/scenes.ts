import type { Lecture } from '@content/lectures/types';

const THEORY_RULES: Array<{ pattern: RegExp; scene: string }> = [
  { pattern: /动态规划|DP/i, scene: 'dp' },
  { pattern: /贪心/i, scene: 'greedy' },
  { pattern: /回溯|N\s*皇后/i, scene: 'backtracking' },
  { pattern: /线性规划|单纯形/i, scene: 'lp' },
  { pattern: /NP|近似算法/i, scene: 'np' },
  { pattern: /支持向量机|SVM/i, scene: 'svm' },
  { pattern: /数论|模运算|筛法|逆元|欧几里得/i, scene: 'number' },
  { pattern: /摊还|斐波那契堆|Fibonacci\s*Heap/i, scene: 'amortized' },
  { pattern: /渐近|增长阶|主定理|复杂度分析/i, scene: 'complexity' },
];

/** 理论课没有算法动画时，用独立图解补上。 */
export function theorySceneForLecture(lecture: Lecture): string | undefined {
  const text = [lecture.title, lecture.summary, ...lecture.points.map((point) => `${point.title} ${point.summary}`), ...lecture.examples.map((example) => `${example.title} ${example.description}`)].join(' ');
  return THEORY_RULES.find((rule) => rule.pattern.test(text))?.scene;
}
