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

/** raw 下标 → 可见步下标（与 usePlayer.jumpToRaw 的映射一致）。 */
export function keyframeVisibleIndex(rawIndex: number, visibleSteps: number[]): number {
  let best = 0;
  for (let i = 0; i < visibleSteps.length; i += 1) {
    if (visibleSteps[i] <= rawIndex) best = i;
    else break;
  }
  return best;
}

/** 关键帧去重后的可见步目标（多个 raw 关键帧可能落到同一可见步）。 */
export function keyframeVisibleTargets(keyframes: Keyframe[], visibleSteps: number[]): number[] {
  const targets = keyframes.map((keyframe) => keyframeVisibleIndex(keyframe.rawIndex, visibleSteps));
  return [...new Set(targets)].sort((a, b) => a - b);
}

/**
 * 下一个/上一个关键帧的可见步目标：跳过所有映射到当前可见步的 raw 帧，
 * 避免“连点下一个关键帧却停在原地”。
 */
export function nextKeyframeVisible(
  keyframes: Keyframe[],
  visibleSteps: number[],
  currentVisible: number,
  direction: 1 | -1,
): number | null {
  const targets = keyframeVisibleTargets(keyframes, visibleSteps);
  if (direction === 1) return targets.find((value) => value > currentVisible) ?? null;
  for (let i = targets.length - 1; i >= 0; i -= 1) {
    if (targets[i] < currentVisible) return targets[i];
  }
  return null;
}
