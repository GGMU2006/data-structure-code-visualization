import { describe, expect, it } from 'vitest';
import { traceFromNativeSnapshots } from '@engine/native/trace';
import type { NativeSnapshot } from '@engine/native/gdb';

function scalar(name: string, value: string): NativeSnapshot['locals'][number] {
  return { name, value: { kind: 'scalar', type: 'int', value } };
}

describe('G0 Native Trace 增量契约', () => {
  it('未变化的变量不重复 dirty，消失变量进入 removed，completed 可控', () => {
    const snapshots: NativeSnapshot[] = [
      { line: 2, function: 'main', locals: [scalar('a', '1'), scalar('b', '2')] },
      { line: 3, function: 'main', locals: [scalar('a', '1'), scalar('b', '2')] },
      { line: 4, function: 'main', locals: [scalar('a', '3')] },
    ];
    const trace = traceFromNativeSnapshots(snapshots, '3', 'main.cpp', false);
    expect(trace.meta.completed).toBe(false);
    expect(trace.steps[0].dirty.map((obj) => obj.kind)).toHaveLength(2);
    expect(trace.steps[1].dirty).toHaveLength(0);
    expect(trace.steps[1].removed).toHaveLength(0);
    expect(trace.steps[2].dirty).toHaveLength(1);
    expect(trace.steps[2].removed).toHaveLength(1);
  });
});
