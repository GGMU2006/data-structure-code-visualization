/** 讲义知识图谱的静态数据结构：按课程/讲义顺序组织知识点与例题。 */

export type LectureCourse = 'ds' | 'algo';

export interface LecturePoint {
  title: string;
  summary: string;
}

export interface LectureExample {
  title: string;
  description: string;
}

export interface Lecture {
  id: string;
  course: LectureCourse;
  /** 课程内的讲义顺序，从 1 开始 */
  order: number;
  title: string;
  /** 来源文件名/章节，便于对照原始讲义 */
  source: string;
  summary: string;
  points: LecturePoint[];
  examples: LectureExample[];
}
