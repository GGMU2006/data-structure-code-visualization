import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';

function run(id: string, stdin: string): string {
  const meta = getAlgorithm(id)!;
  const trace = runC({
    files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
    entry: meta.entry,
    stdin,
    language: 'cpp',
  });
  expect(trace.error, id).toBeUndefined();
  return trace.output ?? '';
}

describe('C13 教学规模约束', () => {
  it('爬楼梯 n=45 正确，n=46 明确拒绝', () => {
    expect(run('dp/climb-stairs', '45').trim()).toBe('1836311903');
    expect(run('dp/climb-stairs', '46')).toContain('0..45');
  });

  it('不同路径 20x20 正确，50x50 明确拒绝', () => {
    expect(run('dp/unique-paths', '20 20').trim()).toBe('35345263800');
    expect(run('dp/unique-paths', '50 50')).toContain('1..20');
  });
});
