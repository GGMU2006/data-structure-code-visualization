import type { Lecture } from '@content/lectures/types';

const PROG_RULES: Array<{ pattern: RegExp; scene: string }> = [
  { pattern: /数据类型|变量|运算符|表达式/i, scene: 'prog-memory' },
  { pattern: /语句|控制流|if|while|for|switch/i, scene: 'prog-control' },
  { pattern: /数组|字符串|下标|字符数组/i, scene: 'prog-array' },
  { pattern: /函数|递归|调用栈|参数传递/i, scene: 'prog-call-stack' },
  { pattern: /指针|引用|地址|动态内存/i, scene: 'prog-memory' },
  { pattern: /类与对象|构造|析构|封装|this/i, scene: 'prog-class' },
  { pattern: /运算符重载|operator|友元/i, scene: 'prog-operator' },
  { pattern: /继承|多态|虚函数/i, scene: 'prog-inheritance' },
  { pattern: /模板|template|泛型/i, scene: 'prog-template' },
  { pattern: /.*/, scene: 'prog-control' },
];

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
  const text = [
    lecture.title,
    lecture.summary,
    ...lecture.points.map((point) => `${point.title} ${point.summary}`),
    ...lecture.examples.map((example) => `${example.title} ${example.description}`),
  ].join(' ');
  const rules = lecture.course === 'prog' ? PROG_RULES : THEORY_RULES;
  return rules.find((rule) => rule.pattern.test(text))?.scene;
}
