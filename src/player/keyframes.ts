/** 关键帧：带讲解、语义动作或资源事件的步骤，用于时间轴刻度与跳转。 */

import type { Step } from '@shared/trace';

export interface Keyframe {
  rawIndex: number;
  note: string;
  line: number;
  file: string;
}

const MAX_KEYFRAMES = 40;
const MAX_NOTE_KEYFRAMES = 32;

function sample(list: Keyframe[], limit: number): Keyframe[] {
  if (list.length <= limit) return list;
  if (limit <= 1) return [list[0]];
  const result: Keyframe[] = [];
  const step = (list.length - 1) / (limit - 1);
  for (let index = 0; index < limit; index += 1) result.push(list[Math.round(index * step)]);
  return result;
}

export function buildKeyframes(steps: Step[]): Keyframe[] {
  const notes: Keyframe[] = [];
  const events: Keyframe[] = [];
  const seenNotes = new Set<string>();
  const seenEventIndices = new Set<number>();

  steps.forEach((step, rawIndex) => {
    const note = step.explain?.note;
    if (note) {
      const key = `${step.file}:${step.line}:${note}`;
      if (!seenNotes.has(key)) {
        seenNotes.add(key);
        notes.push({ rawIndex, note, line: step.line, file: step.file });
      }
      return;
    }
    const semantic = Boolean(step.explain?.kind) || Boolean(step.explain?.focus?.length);
    const resource = ['alloc', 'free', 'io', 'error', 'end'].includes(step.kind);
    if (!semantic && !resource) return;
    if (seenEventIndices.has(rawIndex)) return;
    seenEventIndices.add(rawIndex);
    // 语义事件（compare/swap/visit/alloc…）允许在同一行重复出现：循环中的每次交换都是一个关键点
    events.push({ rawIndex, note: '', line: step.line, file: step.file });
  });

  if (notes.length >= MAX_KEYFRAMES) return sample(notes, MAX_KEYFRAMES).sort((a, b) => a.rawIndex - b.rawIndex);
  const noteSelection = notes.length > MAX_NOTE_KEYFRAMES ? sample(notes, MAX_NOTE_KEYFRAMES) : notes;
  const remaining = Math.max(0, MAX_KEYFRAMES - noteSelection.length);
  const eventSelection = sample(events, remaining);
  return [...noteSelection, ...eventSelection].sort((a, b) => a.rawIndex - b.rawIndex);
}
