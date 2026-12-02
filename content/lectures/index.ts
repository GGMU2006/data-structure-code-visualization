/** 讲义知识图谱：程序设计 + 数据结构 PDF 讲义 + 算法设计 PPTX 课件。 */

import type { Lecture, LectureCourse } from './types';
import { PROG_LECTURES } from './prog';
import { DS_LECTURES } from './ds';
import { ALGO_LECTURES } from './algo';
import { SUMMER_LECTURES } from './summer';

export const LECTURES: Lecture[] = [...PROG_LECTURES, ...DS_LECTURES, ...ALGO_LECTURES, ...SUMMER_LECTURES];

export const LECTURE_MAP = new Map(LECTURES.map((lecture) => [lecture.id, lecture]));

export const LECTURE_COURSES = [
  { key: 'prog' as const, title: '程序设计', subtitle: 'C/C++ 第 1–10 章 PDF', count: PROG_LECTURES.length },
  { key: 'ds' as const, title: '数据结构', subtitle: '第 1–6 章 PDF 讲义 + 图算法补充', count: DS_LECTURES.length },
  { key: 'algo' as const, title: '算法设计与分析', subtitle: 'P0–P17 PPTX 课件', count: ALGO_LECTURES.length },
  { key: 'summer' as const, title: '暑期编程综合实践', subtitle: '2025 级短学期资料 + EOJ 专题', count: SUMMER_LECTURES.length },
];

export function lecturesOf(course: LectureCourse): Lecture[] {
  return LECTURES.filter((lecture) => lecture.course === course).sort((a, b) => a.order - b.order);
}
