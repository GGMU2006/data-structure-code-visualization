import { describe, expect, it } from 'vitest';
import { runC } from '../../engine/cinterp';
import { validateTrace } from '../../shared/trace';

function run(source: string, limits = {}, stdin = '') {
  return runC({ files: [{ id: 'main.c', path: 'main.c', source }], stdin, limits });
}

describe('cinterp 预算', () => {
  it('死循环在 maxExecSteps 内截断', () => {
    const trace = run('int main() { while (1) { } return 0; }', {
      maxExecSteps: 500,
      maxTraceSteps: 2000,
    });
    expect(trace.error).toBeUndefined();
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('steps');
    expect(trace.steps.length).toBeGreaterThan(0);
  });

  it('死循环在 timeMs 内截断', () => {
    const started = Date.now();
    const trace = run('int main() { int i = 0; while (1) { i = i + 1; } return 0; }', {
      maxExecSteps: 20_000_000,
      maxTraceSteps: 100_000,
      timeMs: 1,
    });
    const elapsed = Date.now() - started;
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('time');
    expect(elapsed).toBeLessThan(10_000);
  });

  it('录制步数上限后继续执行', () => {
    const source = 'int main() { for (int i = 0; i < 500; i++) printf("x"); return 0; }';
    const trace = run(source, { maxTraceSteps: 20, maxExecSteps: 100_000 });
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('traceSteps');
    expect(trace.steps.length).toBe(20);
    // 继续执行：统计到的输出字节远大于前 20 步录制到的输出
    const recorded = trace.steps.map((step) => step.out ?? '').join('').length;
    expect(trace.stats?.outputBytes).toBe(500);
    expect(recorded).toBeLessThan(500);
  });

  it('递归过深报错且不抛异常', () => {
    const trace = run('int f(int n) { return f(n + 1) + 1; } int main() { return f(0); }', {
      maxDepth: 30,
    });
    expect(trace.error).toBeDefined();
    expect(trace.error?.message).toContain('深度');
    expect(trace.meta.limitsHit).toBe('depth');
    expect(trace.steps.length).toBeGreaterThan(0);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('对象数量上限', () => {
    const source =
      'struct N { int v; struct N *next; };\nint main() { struct N *head = 0; for (int i = 0; i < 100; i++) { struct N *p = (struct N *)malloc(sizeof(struct N)); p->v = i; p->next = head; head = p; } return 0; }';
    const trace = run(source, { maxObjects: 40, maxTraceSteps: 5000 });
    expect(trace.error).toBeDefined();
    expect(trace.error?.message).toContain('对象数量超过上限');
    expect(trace.meta.limitsHit).toBe('objects');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('默认预算可跑完普通程序', () => {
    const trace = runC({
      files: [{ id: 'main.c', path: 'main.c', source: 'int main() { printf("ok\\n"); return 0; }' }],
    });
    expect(trace.error).toBeUndefined();
    expect(trace.meta.truncated).toBeUndefined();
    expect(trace.stats?.steps).toBeGreaterThan(0);
  });
});
