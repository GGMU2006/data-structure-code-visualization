/** 讲义知识图谱的静态数据结构：按课程/讲义顺序组织知识点与例题。 */

export type LectureCourse = 'prog' | 'ds' | 'algo' | 'summer';

export interface LecturePoint {
  title: string;
  summary: string;
}

export interface LectureExample {
  title: string;
  description: string;
  /** 该例题自己的算法 demo；不设置表示尚未建立例题级覆盖。 */
  algorithm?: string;
  /** 该例题自己的知识点图解；不设置表示尚未建立例题级覆盖。 */
  concept?: string;
  /** 例题级讲解与代码；集中维护在 example-details 中，也可在这里覆盖。 */
  explanation?: string;
  code?: string;
  language?: 'cpp' | 'python' | 'text';
  algorithms?: string[];
}

/** 精读章节：不是一句话总结，而是可以独立阅读的讲义正文。 */
export interface LectureSection {
  title: string;
  paragraphs: string[];
  /** 重难点 / 考试高频，渲染成醒目标记 */
  key?: boolean;
  /** 具体例子、手算过程或类比 */
  example?: string;
  /** 易错点 / 记忆提示 */
  tip?: string;
  /** 可直接阅读的 C++ 项目/示例代码 */
  code?: string;
}

export interface LectureDetail {
  id: string;
  /** 这一讲解决什么问题、先修什么 */
  intro: string;
  sections: LectureSection[];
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
