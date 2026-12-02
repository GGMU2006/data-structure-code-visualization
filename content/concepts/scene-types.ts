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
}

export interface ConceptScene {
  width: number;
  height: number;
  frames: ConceptFrame[];
}
