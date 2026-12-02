/** 知识点独立图解动画：不执行算法代码，而是按分镜展示概念。 */

export type ConceptTone = 'cyan' | 'amber' | 'violet' | 'green' | 'muted';

export interface ConceptNode {
  id: string;
  x: number;
  y: number;
  label: string;
  sub?: string;
  w?: number;
  h?: number;
  kind?: 'box' | 'pill' | 'circle' | 'label';
  tone?: ConceptTone;
}

export interface ConceptEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  tone?: ConceptTone;
}

export interface ConceptFrame {
  title: string;
  note: string;
  nodes: ConceptNode[];
  edges?: ConceptEdge[];
  /** 本步要强调的节点 id；不填时由播放器高亮“相对上一步新增/变化的节点”。 */
  highlight?: string[];
  /** 本步操作，例如 push(40)、比较 A[2] 与 A[3]。 */
  operation?: string;
}

export interface ConceptScene {
  width: number;
  height: number;
  frames: ConceptFrame[];
}
