import { describe, expect, it } from 'vitest';
import { runPython } from '@engine/pytracer';

describe('Python 完成状态契约', () => {
  it('录制预算中止时不能显示完整执行结束', async () => {
    const trace = await runPython({
      files: [{ id: 'main.py', path: 'main.py', source: 'for i in range(100):\n    x = i\nprint("DONE")\n' }],
      entry: 'main.py',
      limits: { maxTraceSteps: 20, maxExecSteps: 10000, timeMs: 8000 },
    });
    expect(trace.steps.length).toBeLessThanOrEqual(20);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.completed).toBe(false);
    expect(trace.error?.message ?? '').toContain('轨迹步数');
    expect(trace.output ?? '').not.toContain('DONE');
  });
});
