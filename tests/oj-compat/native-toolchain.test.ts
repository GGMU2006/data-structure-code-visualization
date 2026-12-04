import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe('G0 工具链预检', () => {
  it('g++ 与 gdb 必须可用，缺失时本批验收必须变红而不是静默 skip', () => {
    expect(has('g++'), '缺少 g++：G0 原生探针无法验证').toBe(true);
    expect(has('gdb'), '缺少 gdb：G0 原生探针无法验证').toBe(true);
  });
});
