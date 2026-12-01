/** 关键帧：带讲解或特殊事件的步骤，用于时间轴刻度与跳转。 */

import type { Step } from '@shared/trace';

export interface Keyframe {
  rawIndex: number;
  note: string;
  line: number;
  file: string;
}

export function buildKeyframes(steps: Step[]): Keyframe[] {
  const seen = new Set<string>();
  const keyframes: Keyframe[] = [];
  steps.forEach((step, rawIndex) => {
    const isKey =
      Boolean(step.explain?.note) ||
      ['call', 'return', 'alloc', 'free', 'io', 'end', 'error'].includes(step.kind);
    if (!isKey) return;
    const key = `${step.file}:${step.line}`;
    if (seen.has(key)) return;
    seen.add(key);
    keyframes.push({ rawIndex, note: step.explain?.note ?? '', line: step.line, file: step.file });
  });
  return keyframes;
}
