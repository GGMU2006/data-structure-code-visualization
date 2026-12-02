import { describe, expect, it } from 'vitest';
import { computeFitZoom } from '@/components/VizCards';

function fakeContainer(available: number, stackHeight: number): HTMLElement {
  return {
    clientHeight: available,
    querySelector: () => ({ scrollHeight: stackHeight }),
  } as unknown as HTMLElement;
}

describe('可视化全览缩放', () => {
  it('面板总高度超过可视区时按比例缩小', () => {
    expect(computeFitZoom(fakeContainer(600, 1200), 1)).toBe(0.47);
  });

  it('已经能放下时不放大超过 100%', () => {
    expect(computeFitZoom(fakeContainer(600, 400), 1)).toBe(1);
  });

  it('最小不低于 25%', () => {
    expect(computeFitZoom(fakeContainer(200, 4000), 1)).toBe(0.25);
  });
});
