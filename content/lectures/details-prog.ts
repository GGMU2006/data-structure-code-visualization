import type { LectureDetail } from './types';

import { PROG_DETAILS_A } from './details-prog-a';
import { PROG_DETAILS_B } from './details-prog-b';

/** 程序设计课程第 1–10 章精读正文。 */
export const PROG_DETAILS: Record<string, LectureDetail> = {
  ...PROG_DETAILS_A,
  ...PROG_DETAILS_B,
};
