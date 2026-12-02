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

const PROG_SCENE_BY_ID: Record<string, string> = {
  'prog-ch1-intro': 'prog-control',
  'prog-ch2-types': 'prog-memory',
  'prog-ch3-control-flow': 'prog-control',
  'prog-ch4-array-string': 'prog-array',
  'prog-ch5-functions': 'prog-call-stack',
  'prog-ch6-pointers': 'prog-memory',
  'prog-ch7-class-object': 'prog-class',
  'prog-ch8-operator-overload': 'prog-operator',
  'prog-ch9-inheritance': 'prog-inheritance',
  'prog-ch10-templates': 'prog-template',
};

const DS_SCENE_BY_ID: Record<string, string> = {
  'ds-linear': 'linked-list',
  'ds-stack-queue': 'stack',
  'ds-string': 'string-match',
  'ds-tree': 'tree-traversal',
  'ds-disset': 'union-find',
  'ds-graph': 'graph-traversal',
  'ds-prim': 'mst',
  'ds-dijkstra': 'shortest-path',
  'ds-euler': 'graph-traversal',
};

const SUMMER_SCENE_BY_ID: Record<string, string> = {
  'summer-io': 'prog-control',
  'summer-base': 'prog-memory',
  'summer-sort': 'sorting',
  'summer-string': 'string-match',
  'summer-bigint': 'prog-array',
  'summer-set': 'union-find',
  'summer-dp': 'dp',
  'summer-project': 'prog-control',
};

/** 理论课没有算法动画时，用独立图解补上；课程主题走显式 ID 映射。 */
export function theorySceneForLecture(lecture: Lecture): string | undefined {
  if (lecture.course === 'prog') return PROG_SCENE_BY_ID[lecture.id];
  if (lecture.course === 'ds') return DS_SCENE_BY_ID[lecture.id] ?? THEORY_RULES.find((rule) => rule.pattern.test(lecture.title))?.scene;
  if (lecture.course === 'summer') return SUMMER_SCENE_BY_ID[lecture.id];
  const text = [
    lecture.title,
    lecture.summary,
    ...lecture.points.map((point) => `${point.title} ${point.summary}`),
    ...lecture.examples.map((example) => `${example.title} ${example.description}`),
  ].join(' ');
  return THEORY_RULES.find((rule) => rule.pattern.test(text))?.scene;
}
