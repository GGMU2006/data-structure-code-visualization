import { beforeAll, describe, expect, it } from 'vitest';
import { validateTrace } from '@shared/trace';
import { resolvePythonRuntime, runPython } from '@engine/pytracer';
import { ensurePythonRuntime, outputOf, pyFile } from './helpers';

beforeAll(() => {
  ensurePythonRuntime();
}, 600_000);

describe('Python 错误与预算', () => {
  it('语法错误：行号正确、带中文 hint', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = 1
b = 2
x = 
`),
      ],
    });

    expect(trace.error).toBeTruthy();
    expect(trace.error?.file).toBe('main.py');
    expect(trace.error?.line).toBe(3);
    expect(trace.error?.message).toContain('SyntaxError');
    expect(trace.error?.hint).toMatch(/[\u4e00-\u9fa5]/);
    expect(trace.steps.length).toBeGreaterThanOrEqual(1);
    expect(validateTrace(trace)).toEqual([]);
    expect(outputOf(trace)).toBe('');
  });

  it('运行时异常 ZeroDivisionError：行号正确', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = 10
b = 0
print(a / b)
`),
      ],
    });

    expect(trace.error?.file).toBe('main.py');
    expect(trace.error?.line).toBe(3);
    expect(trace.error?.message).toContain('ZeroDivisionError');
    expect(trace.error?.hint).toMatch(/除数为 0/);
    expect(validateTrace(trace)).toEqual([]);
    // 异常前执行的输出仍然保留
    expect(outputOf(trace)).toBe('');
    const kinds = new Set(trace.steps.map((step) => step.kind));
    expect(kinds.has('error')).toBe(true);
  });

  it('运行时异常 IndexError：行号正确', async () => {
    const trace = await runPython({
      files: [
        pyFile(`xs = [1, 2, 3]
i = 5
print(xs[i])
`),
      ],
    });

    expect(trace.error?.line).toBe(3);
    expect(trace.error?.message).toContain('IndexError');
    expect(trace.error?.hint).toMatch(/下标越界/);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('异常前已经产生的输出会保留在轨迹里', async () => {
    const trace = await runPython({
      files: [
        pyFile(`print("start")
xs = []
print(xs[0])
`),
      ],
    });

    expect(trace.error?.line).toBe(3);
    expect(outputOf(trace)).toBe('start\n');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('死循环：步数预算内返回，meta.limitsHit / error 有值', async () => {
    const started = Date.now();
    const trace = await runPython({
      files: [
        pyFile(`i = 0
while True:
    i += 1
`),
      ],
      limits: { maxTraceSteps: 600, timeMs: 8000 },
    });
    const elapsed = Date.now() - started;

    expect(elapsed).toBeLessThan(20_000);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBeTruthy();
    expect(trace.error).toBeTruthy();
    expect(trace.error?.message).toMatch(/上限/);
    expect(trace.steps.length).toBeLessThanOrEqual(600);
    expect(trace.steps.length).toBeGreaterThan(0);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('死循环：时间预算也会触发（软超时）', async () => {
    const started = Date.now();
    const trace = await runPython({
      files: [
        pyFile(`while True:
    pass
`),
      ],
      limits: { maxTraceSteps: 1_000_000, maxExecSteps: 1_000_000, timeMs: 700 },
    });
    const elapsed = Date.now() - started;

    expect(elapsed).toBeLessThan(20_000);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('time');
    expect(trace.error?.message).toMatch(/时间|超时/);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('递归深度预算：limitsHit = depth', async () => {
    const trace = await runPython({
      files: [
        pyFile(`def dive(n):
    return dive(n + 1)


dive(0)
`),
      ],
      limits: { maxDepth: 40, timeMs: 5000 },
    });

    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('depth');
    expect(trace.error?.hint).toMatch(/递归/);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('执行行数预算：limitsHit = exec', async () => {
    const trace = await runPython({
      files: [
        pyFile(`i = 0
while True:
    i += 1
`),
      ],
      limits: { maxExecSteps: 20, maxTraceSteps: 5000, timeMs: 5000 },
    });

    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('exec');
    expect(trace.error?.message).toMatch(/执行行数/);
    expect(trace.steps.length).toBeLessThanOrEqual(25);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('对象数量预算：limitsHit = objects', async () => {
    const trace = await runPython({
      files: [
        pyFile(`items = []
for i in range(50):
    items.append({"id": i})
print(len(items))
`),
      ],
      limits: { maxObjects: 5, timeMs: 5000 },
    });

    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('objects');
    expect(trace.error?.message).toMatch(/对象数量超过上限/);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('输出字节预算：limitsHit = output 且输出被截断', async () => {
    const trace = await runPython({
      files: [pyFile('for i in range(1000):\n    print(i)\n')],
      limits: { maxOutputBytes: 20, maxTraceSteps: 1000, timeMs: 5000 },
    });

    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('output');
    expect(trace.error?.message).toMatch(/输出超过上限/);
    expect(Buffer.byteLength(outputOf(trace), 'utf8')).toBeLessThanOrEqual(20);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('阻塞在单行代码内：TS 侧硬超时会 kill 进程', async () => {
    const started = Date.now();
    const trace = await runPython({
      files: [
        pyFile(`import time
time.sleep(30)
print(1)
`),
      ],
      limits: { timeMs: 300, maxTraceSteps: 1000 },
    });
    const elapsed = Date.now() - started;

    expect(elapsed).toBeLessThan(15_000);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('time');
    expect(trace.error?.message).toMatch(/时间|超时/);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('pythonPath 不存在时不抛异常', async () => {
    const missing = resolvePythonRuntime().python.replace(/python\.exe$/i, 'python-missing.exe');
    const trace = await runPython({
      files: [pyFile('print(1)\n')],
      pythonPath: missing,
    });

    expect(trace.error?.message).toMatch(/找不到 Python 运行时/);
    expect(trace.steps.length).toBe(1);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('files 为空时不抛异常', async () => {
    const trace = await runPython({ files: [] });
    expect(trace.error?.message).toMatch(/没有可执行/);
    expect(trace.steps.length).toBe(1);
    expect(validateTrace(trace)).toEqual([]);
  });
});
