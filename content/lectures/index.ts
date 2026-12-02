/** 讲义知识图谱：数据结构 PDF 讲义 + 算法设计 PPTX 课件。 */

import type { Lecture } from './types';
import { DS_LECTURES } from './ds';
import { ALGO_LECTURES } from './algo';

export const LECTURES: Lecture[] = [...DS_LECTURES, ...ALGO_LECTURES];

export const LECTURE_MAP = new Map(LECTURES.map((lecture) => [lecture.id, lecture]));

export const LECTURE_COURSES = [
  { key: 'ds' as const, title: '数据结构', subtitle: '第 1–6 章 PDF 讲义 + 图算法补充', count: DS_LECTURES.length },
  { key: 'algo' as const, title: '算法设计与分析', subtitle: 'P0–P17 PPTX 课件', count: ALGO_LECTURES.length },
];

export function lecturesOf(course: 'ds' | 'algo'): Lecture[] {
  return LECTURES.filter((lecture) => lecture.course === course).sort((a, b) => a.order - b.order);
}
