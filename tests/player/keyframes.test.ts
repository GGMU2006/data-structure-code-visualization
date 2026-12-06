import { describe, expect, it } from 'vitest';
import { keyframeVisibleIndex, keyframeVisibleTargets, nextKeyframeVisible } from '@/player/keyframes';
import type { Keyframe } from '@/player/keyframes';

const kf = (rawIndex: number): Keyframe => ({ rawIndex, note: '', line: 1, file: 'main.cpp' });

describe('关键帧 → 可见步映射', () => {
  const visibleSteps = [0, 2, 4, 6, 8, 10];

  it('raw 下标映射到最后一个不大于它的可见步', () => {
    expect(keyframeVisibleIndex(0, visibleSteps)).toBe(0);
    expect(keyframeVisibleIndex(2, visibleSteps)).toBe(1);
    expect(keyframeVisibleIndex(3, visibleSteps)).toBe(1);
    expect(keyframeVisibleIndex(10, visibleSteps)).toBe(5);
    expect(keyframeVisibleIndex(11, visibleSteps)).toBe(5);
  });

  it('多个 raw 关键帧落到同一可见步时去重', () => {
    expect(keyframeVisibleTargets([kf(2), kf(3), kf(4), kf(5), kf(6)], visibleSteps)).toEqual([1, 2, 3]);
  });

  it('下一个关键帧跳过映射到当前可见步的 raw 帧（不再原地不动）', () => {
    const keyframes = [kf(2), kf(3), kf(4), kf(5), kf(8)];
    expect(nextKeyframeVisible(keyframes, visibleSteps, 1, 1)).toBe(2);
    expect(nextKeyframeVisible(keyframes, visibleSteps, 2, 1)).toBe(4);
    expect(nextKeyframeVisible(keyframes, visibleSteps, 4, 1)).toBe(null);
  });

  it('上一个关键帧同样跳过同一可见步', () => {
    const keyframes = [kf(2), kf(3), kf(4), kf(6), kf(8)];
    expect(nextKeyframeVisible(keyframes, visibleSteps, 3, -1)).toBe(2);
    expect(nextKeyframeVisible(keyframes, visibleSteps, 2, -1)).toBe(1);
    expect(nextKeyframeVisible(keyframes, visibleSteps, 0, -1)).toBe(null);
  });

  it('空关键帧/空可见步返回 null 或 0', () => {
    expect(nextKeyframeVisible([], visibleSteps, 2, 1)).toBe(null);
    expect(keyframeVisibleIndex(5, [])).toBe(0);
  });
});
