import { beforeAll, describe, expect, it } from 'vitest';
import type { Prim } from '@shared/trace';
import { validateTrace } from '@shared/trace';
import { runPython } from '@engine/pytracer';
import { ensurePythonRuntime, findVar, outputOf, pyFile } from './helpers';

beforeAll(() => {
  ensurePythonRuntime();
}, 600_000);

describe('Python 基础执行', () => {
  it('算术、循环与输出', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = 7
b = 3
print(a + b)
print(a / b)
print(a // b)
for i in range(4):
    a += i
print(a)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(trace.meta.language).toBe('python');
    expect(trace.meta.files).toEqual([{ id: 'main.py', path: 'main.py' }]);
    expect(validateTrace(trace)).toEqual([]);
    expect(outputOf(trace)).toBe('10\n2.3333333333333335\n2\n13\n');
    expect(trace.steps.length).toBeGreaterThan(5);
    expect(trace.stats?.steps).toBe(trace.steps.length);
    expect(trace.stats?.outputBytes).toBe(Buffer.byteLength(outputOf(trace), 'utf8'));
    // 每一步 i 必须与下标一致（validateTrace 已覆盖，这里再显式兜底）
    trace.steps.forEach((step, index) => expect(step.i).toBe(index));
  });

  it('函数递归：call/return 步与 maxDepth', async () => {
    const trace = await runPython({
      files: [
        pyFile(`def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)


print(fact(5))
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('120\n');
    expect(validateTrace(trace)).toEqual([]);
    const kinds = new Set(trace.steps.map((step) => step.kind));
    expect(kinds.has('call')).toBe(true);
    expect(kinds.has('return')).toBe(true);
    expect(trace.stats?.maxDepth).toBeGreaterThanOrEqual(5);

    // 帧顺序：外层在前、当前帧在后，depth 从 0 开始连续
    const deep = trace.steps.find((step) => step.frames.length >= 4);
    expect(deep).toBeTruthy();
    deep?.frames.forEach((frame, index) => expect(frame.depth).toBe(index));
    // 最外层一定是模块帧，且全局变量 scope='global'
    expect(deep?.frames[0].fn).toBe('<module>');
    const globalVar = deep?.frames[0].vars.find((item) => item.name === 'fact');
    expect(globalVar).toBeUndefined(); // 函数对象不进入变量面板
    const paramVar = trace.steps
      .flatMap((step) => step.frames)
      .flatMap((frame) => frame.vars)
      .find((item) => item.name === 'n');
    expect(paramVar?.scope).toBe('param');
  });

  it('input() 从 stdin 读取', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = int(input())
b = int(input())
print(a + b)
`),
      ],
      stdin: '3\n4\n',
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('7\n');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('sys.stdin.read / readline 支持', async () => {
    const trace = await runPython({
      files: [
        pyFile(`import sys
first = sys.stdin.readline().strip()
rest = sys.stdin.read().split()
print(first, sum(int(x) for x in rest))
`),
      ],
      stdin: '3\n1 2 3\n',
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('3 6\n');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('中文与 emoji 输出正常', async () => {
    const trace = await runPython({
      files: [
        pyFile(`name = "数据结构"
print("中文😀", name)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('中文😀 数据结构\n');
    const val = findVar(trace, 'name') as Prim | undefined;
    expect(val).toMatchObject({ k: 'prim', t: 'str' });
    expect(val?.v).toContain('数据结构');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('变量作用域：global / local / param', async () => {
    const trace = await runPython({
      files: [
        pyFile(`base = 10
def compute(x):
    doubled = x * 2
    return doubled + base


print(compute(3))
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('16\n');

    const globalStep = trace.steps.find(
      (step) => step.frames.length === 1 && step.frames[0].vars.some((v) => v.name === 'base'),
    );
    expect(globalStep?.frames[0].vars.find((v) => v.name === 'base')?.scope).toBe('global');

    const innerStep = trace.steps.find(
      (step) => step.frames.length === 2 && step.frames[1].vars.some((v) => v.name === 'doubled'),
    );
    expect(innerStep?.frames[0].vars.find((v) => v.name === 'base')?.scope).toBe('global');
    expect(innerStep?.frames[1].vars.find((v) => v.name === 'doubled')?.scope).toBe('local');
    expect(innerStep?.frames[1].vars.find((v) => v.name === 'x')?.scope).toBe('param');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('stderr 合并进输出并带前缀', async () => {
    const trace = await runPython({
      files: [
        pyFile(`import sys
print("out")
print("warn", file=sys.stderr)
print("done")
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('out\n[stderr] warn\ndone\n');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('空源码也能得到合法轨迹', async () => {
    const trace = await runPython({ files: [pyFile('')] });
    expect(trace.error).toBeUndefined();
    expect(trace.steps.length).toBeGreaterThanOrEqual(1);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('sys.exit() 视为正常结束，保留已产生的输出', async () => {
    const trace = await runPython({
      files: [
        pyFile(`import sys
print("before")
sys.exit(0)
print("after")
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('before\n');
    expect(trace.steps[trace.steps.length - 1].kind).toBe('end');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('os._exit(0) 视为正常结束（没有 done 消息）', async () => {
    const trace = await runPython({
      files: [
        pyFile(`import os
print("bye")
os._exit(0)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('bye\n');
    expect(validateTrace(trace)).toEqual([]);
  });
});
