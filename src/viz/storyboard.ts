import type { Trace } from '@shared/trace';

export interface StoryBeat {
  raw: number;
  line: number;
  note: string;
}

/** 将 trace 的连续讲解切换展开为教学分镜；不丢弃尾部阶段。 */
export function buildStoryBeats(trace: Trace): StoryBeat[] {
  const beats: StoryBeat[] = [];
  let previous = '';
  for (const step of trace.steps) {
    const note = step.explain?.note?.trim();
    if (!note || note === previous) continue;
    previous = note;
    beats.push({ raw: step.i, line: step.line, note });
  }
  return beats;
}

/** 当前步骤所属阶段：从本分镜起点到下一起点前，最后一个持续到轨迹结束。 */
export function activeStoryBeatIndex(beats: StoryBeat[], rawIndex: number): number {
  let active = -1;
  for (let index = 0; index < beats.length; index += 1) {
    const start = beats[index].raw;
    const next = beats[index + 1]?.raw ?? Number.POSITIVE_INFINITY;
    if (rawIndex >= start && rawIndex < next) active = index;
  }
  return active;
}
