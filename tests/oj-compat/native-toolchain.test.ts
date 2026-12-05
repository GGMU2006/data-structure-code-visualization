import { describe, expect, it } from 'vitest';
import { hasNativeTool } from '../helpers/native-tools';


describe('G0 工具链预检', () => {
  it('g++ 与 gdb 必须可用，缺失时本批验收必须变红而不是静默 skip', () => {
    expect(hasNativeTool('g++'), '缺少 g++：G0 原生探针无法验证').toBe(true);
    expect(hasNativeTool('gdb'), '缺少 gdb：G0 原生探针无法验证').toBe(true);
  });
});
