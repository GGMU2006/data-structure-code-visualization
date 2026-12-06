import { describe, expect, it } from 'vitest';
import { createImportGate } from '@/editor/importGate';

/**
 * S2-01 必验：深链导入“仅消费一次”。
 * 同一个 algo:variant（或 template）重复触发时不重复导入；
 * 不同 key 各自消费一次；消费记录不会重复。
 */
describe('S2-01 深链导入只消费一次', () => {
  it('同一 key 第二次触发被拒绝', () => {
    const gate = createImportGate();
    expect(gate.consume('dp/lcs:')).toBe(true);
    expect(gate.consume('dp/lcs:')).toBe(false);
    expect(gate.consume('dp/lcs:')).toBe(false);
    expect(gate.consumedKeys()).toEqual(['dp/lcs:']);
  });

  it('不同 variant / 不同算法各自消费一次', () => {
    const gate = createImportGate();
    expect(gate.consume('dp/lcs:')).toBe(true);
    expect(gate.consume('dp/lcs:vector')).toBe(true);
    expect(gate.consume('tree/inorder:')).toBe(true);
    expect(gate.consume('dp/lcs:vector')).toBe(false);
    expect(gate.consumedKeys()).toEqual(['dp/lcs:', 'dp/lcs:vector', 'tree/inorder:']);
  });

  it('模板导入用同一套闸门：同一模板不重复载入', () => {
    const gate = createImportGate();
    expect(gate.consume('cpp-lcs')).toBe(true);
    expect(gate.consume('cpp-lcs')).toBe(false);
    expect(gate.consumedKeys()).toEqual(['cpp-lcs']);
  });
});
