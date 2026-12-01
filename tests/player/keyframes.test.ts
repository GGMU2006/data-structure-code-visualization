import { describe, expect, it } from 'vitest';
import type { Step } from '@shared/trace';
import { buildKeyframes } from '@/player/keyframes';

function step(index: number, patch: Partial<Step> = {}): Step {
  return {
    i: index,
    file: 'main.c',
    line: index + 1,
    kind: 'line',
    frames: [],
    dirty: [],
    removed: [],
    ...patch,
  };
}

describe('关键帧', () => {
  it('忽略函数调用/返回，保留讲解与语义动作', () => {
    const steps = [
      step(0, { kind: 'call' }),
      step(1, { explain: { note: '开始时' } }),
      step(2, { explain: { kind: 'compare' } }),
      step(3, { kind: 'return' }),
      step(4, { kind: 'io', out: '1\n' }),
    ];
    const keyframes = buildKeyframes(steps);
    expect(keyframes.map((frame) => frame.rawIndex)).toEqual([1, 2, 4]);
  });

  it('同一行同一讲解只保留一次，避免循环把时间轴挤满', () => {
    const steps = Array.from({ length: 30 }, (_, index) =>
      step(index, { line: 10, explain: { note: '比较相邻元素', kind: 'compare' } }),
    );
    const keyframes = buildKeyframes(steps);
    expect(keyframes).toHaveLength(1);
  });

  it('讲解关键帧优先于普通 focus 事件，并保持原始顺序', () => {
    const steps = Array.from({ length: 60 }, (_, index) =>
      step(index, {
        line: index + 1,
        explain: index % 3 === 0 ? { note: `讲解 ${index}` } : { kind: 'compare' },
      }),
    );
    const keyframes = buildKeyframes(steps);
    expect(keyframes.length).toBeLessThanOrEqual(40);
    expect(keyframes.some((frame) => frame.note.startsWith('讲解'))).toBe(true);
    for (let index = 1; index < keyframes.length; index += 1) {
      expect(keyframes[index].rawIndex).toBeGreaterThan(keyframes[index - 1].rawIndex);
    }
  });
});
