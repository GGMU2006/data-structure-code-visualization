import type { LectureDetail } from './types';

import { PROG_DETAILS } from './details-prog';
import { DS_DETAILS } from './details-ds';
import { ALGO_DETAILS_A } from './details-algo-a';
import { ALGO_DETAILS_B } from './details-algo-b';
import { ALGO_DETAILS_C } from './details-algo-c';

export const LECTURE_DETAILS: Record<string, LectureDetail> = {
  ...PROG_DETAILS,
  ...DS_DETAILS,
  ...ALGO_DETAILS_A,
  ...ALGO_DETAILS_B,
  ...ALGO_DETAILS_C,
};

export function detailFor(id: string): LectureDetail | undefined {
  return LECTURE_DETAILS[id];
}
