/** 算法目录的领域模型：分类、算法元数据、输入预设。 */

export type CategoryId =
  | 'linear'
  | 'stack-queue'
  | 'array-string'
  | 'tree'
  | 'graph'
  | 'search'
  | 'sort'
  | 'dp'
  | 'greedy'
  | 'backtracking'
  | 'advanced';

export type Accent = 'cyan' | 'violet' | 'amber';

export interface Category {
  id: CategoryId;
  /** 中文名 */
  name: string;
  /** 英文名（HUD 装饰用） */
  en: string;
  accent: Accent;
  /** 计划收录条数（内容未就绪时用于展示） */
  planned: number;
  description: string;
}

export interface InputPreset {
  name: string;
  text: string;
}

export interface AlgorithmInput {
  label: string;
  presets: InputPreset[];
  /** 默认预设下标 */
  defaultIndex?: number;
}

export interface Complexity {
  time: string;
  space: string;
  stable?: boolean;
}

export interface Section {
  title: string;
  body: string;
}

/** 同一算法页的替代写法（例如数组版 / vector 版）。 */
export interface AlgorithmVariant {
  id: string;
  label: string;
  description?: string;
  entry: string;
  files: Record<string, string>;
  input?: AlgorithmInput;
  expectedOutput?: string;
}

export type Difficulty = 1 | 2 | 3;

export interface AlgorithmBinding {
  kind: 'graph' | 'tree';
  variable: string;
  representation?: 'matrix' | 'adjList' | 'edgeList';
  directed?: boolean;
  nFrom?: 'input-first';
  noEdge?: number;
  selfLoops?: boolean;
  uField?: string;
  vField?: string;
  wField?: string;
  leftField?: string;
  rightField?: string;
}

export interface AlgorithmMeta {
  /** `分类/短名`，如 `sort/quick` */
  id: string;
  title: string;
  category: CategoryId;
  /** 一句话说明 */
  subtitle: string;
  difficulty: Difficulty;
  tags: string[];
  /** 入口文件名，如 main.c */
  entry: string;
  /** 文件名 -> 源码（构建期从 ?raw 注入） */
  files: Record<string, string>;
  input?: AlgorithmInput;
  /** 预期 stdout（一致性测试断言） */
  expectedOutput: string;
  complexity: Complexity;
  sections: Section[];
  /** 关联 OJ 题目 id（content/problems） */
  oj: string[];
  /** 关联算法 id */
  related: string[];
  /** 关联手册章节 slug */
  chapter?: string;
  /** 同一算法页可切换的替代代码写法 */
  variants?: AlgorithmVariant[];
  /** 可选的结构绑定配置；课程序列化为 GraphBinding/TreeBinding 证据 */
  binding?: AlgorithmBinding;
  /** 面向初学者的详细思路（由 content 构建期从 explain.md 注入） */
  beginner?: string;
  status: 'draft' | 'ready';
}
