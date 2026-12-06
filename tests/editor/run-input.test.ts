import { describe, expect, it } from 'vitest';
import { firstInputNumber, inputChangedSinceRun } from '@/editor/runInput';

describe('S2-01 运行输入归属', () => {
  it('图绑定取输入第一段数字，非法/空输入返回 undefined', () => {
    expect(firstInputNumber('4 3\n0 1 1')).toBe(4);
    expect(firstInputNumber('  7\n1')).toBe(7);
    expect(firstInputNumber('')).toBeUndefined();
    expect(firstInputNumber(null)).toBeUndefined();
    expect(firstInputNumber('abc 1')).toBeUndefined();
    expect(firstInputNumber('0 1')).toBe(0);
  });

  it('没运行过不提示过期；运行后输入变了才算过期', () => {
    expect(inputChangedSinceRun('4 3', null)).toBe(false);
    expect(inputChangedSinceRun('4 3', '4 3')).toBe(false);
    expect(inputChangedSinceRun('4 3\n0 1 1', '4 3')).toBe(true);
    // 运行后把输入清空也算改动
    expect(inputChangedSinceRun('', '4 3')).toBe(true);
    // 空白差异按严格文本比较，避免“看起来一样其实换了输入”
    expect(inputChangedSinceRun('4 3 ', '4 3')).toBe(true);
  });
});
