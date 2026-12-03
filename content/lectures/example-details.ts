import type { LectureExample } from './types';
import { PROG_EXAMPLE_DETAILS } from './example-details-prog';
import { DS_EXAMPLE_DETAILS } from './example-details-ds';
import { SUMMER_EXAMPLE_DETAILS } from './example-details-summer';
import { REVIEW_FIX_EXAMPLE_DETAILS } from './example-details-fixes';
import { EXAMPLE_ALGORITHM_LINKS } from './example-algorithm-links';
import { exampleAlgorithmLinks, EXAMPLE_SAMPLES } from './example-algorithm-links';

export interface ExampleDetail {
  /** 例题级详细讲解；没有时回退到 description。 */
  explanation?: string;
  /** 可独立阅读的示例代码/伪代码。 */
  code?: string;
  language?: 'cpp' | 'python' | 'text';
  /** 代码性质：完整程序、片段、伪代码或纯文字。 */
  kind?: 'full' | 'fragment' | 'pseudo' | 'text';
  /** 适合做动画的例题只填已有算法 ID。 */
  algorithms?: string[];
}

/**
 * 例题级内容集中在这里维护，避免 54 份讲义文件里散落代码。
 * key 使用 `${lectureId}::${example.title}`；测试会校验 key 与例题一一对应。
 */
export const EXAMPLE_DETAILS: Record<string, ExampleDetail> = {
  ...PROG_EXAMPLE_DETAILS,
  ...DS_EXAMPLE_DETAILS,
  ...SUMMER_EXAMPLE_DETAILS,
  ...REVIEW_FIX_EXAMPLE_DETAILS,
};

export function exampleKey(lectureId: string, example: Pick<LectureExample, 'title'>): string {
  return `${lectureId}::${example.title}`;
}

export function getExampleDetail(lectureId: string, example: LectureExample): ExampleDetail {
  return EXAMPLE_DETAILS[exampleKey(lectureId, example)] ?? {};
}

export function exampleAlgorithms(lectureId: string, example: LectureExample): string[] {
  const detail = getExampleDetail(lectureId, example);
  if (example.algorithms?.length) return example.algorithms;
  if (detail.algorithms?.length) return detail.algorithms;
  const mapped = EXAMPLE_ALGORITHM_LINKS[exampleKey(lectureId, example)];
  if (mapped?.length) return mapped;
  return example.algorithm ? [example.algorithm] : [];
}

export { exampleAlgorithmLinks, EXAMPLE_SAMPLES };
