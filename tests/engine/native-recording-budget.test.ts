import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe.skipIf(!(has('g++') && has('gdb')))('G0 原生采集预算', () => {
  it('maxSnapshots=2 时采集端只写 2 条，程序仍完整执行', () => {
    const source = `#include <iostream>
int main(){
    long long sum = 0;
    for (int i = 1; i <= 20; i++) {
        sum += i;
    }
    std::cout << sum;
}`;
    const result = probeNative(source, { maxSnapshots: 2 });
    expect(result.stdout.trim()).toBe('210');
    expect(result.completed).toBe(true);
    expect(result.snapshots).toHaveLength(2);
    expect(result.recordedSnapshots).toBe(2);
    expect(result.recordingTruncated).toBe(true);
  }, 30_000);
});
