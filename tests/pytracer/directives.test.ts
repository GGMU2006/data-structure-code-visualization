import { beforeAll, describe, expect, it } from 'vitest';
import { validateTrace } from '@shared/trace';
import { runPython } from '@engine/pytracer';
import { ensurePythonRuntime, outputOf, pyFile } from './helpers';

beforeAll(() => {
  ensurePythonRuntime();
}, 600_000);

describe('Python 指令注释（explain）', () => {
  it('@note / @focus / @kind 挂到正确的代码行', async () => {
    const trace = await runPython({
      files: [
        pyFile(`def main():
    a = [3, 1, 2]
    best = 0
    # @note 扫描数组并比较
    # @focus a[i], best
    # @kind compare
    for i in range(len(a)):
        if a[i] > best:  # @note 更新当前最大值
            best = a[i]
    return best


print(main())
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('3\n');
    expect(validateTrace(trace)).toEqual([]);

    const loopStep = trace.steps.find((step) => step.line === 7);
    expect(loopStep?.explain).toMatchObject({
      note: '扫描数组并比较',
      kind: 'compare',
      focus: ['a[i]', 'best'],
    });

    const ifStep = trace.steps.find((step) => step.line === 8);
    expect(ifStep?.explain?.note).toBe('更新当前最大值');
    // 行尾指令只带 note，不会把上一行的 kind 带过来
    expect(ifStep?.explain?.kind).toBeUndefined();
    expect(ifStep?.explain?.focus).toBeUndefined();

    // 没有指令的行不应凭空出现 explain
    const plainStep = trace.steps.find((step) => step.line === 2);
    expect(plainStep?.explain).toBeUndefined();

    // stats 按 explain.kind 统计 compare
    expect(trace.stats?.steps).toBe(trace.steps.length);
    expect(trace.stats?.compares).toBeGreaterThan(0);
  });

  it('多行连续指令合并到同一条代码行', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = [1, 2]
# @note 访问第一个元素
# @focus a[0]
# @kind visit
print(a[0])
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('1\n');
    const step = trace.steps.find((item) => item.line === 5);
    expect(step?.explain).toEqual({
      note: '访问第一个元素',
      focus: ['a[0]'],
      kind: 'visit',
    });
    expect(validateTrace(trace)).toEqual([]);
  });

  it('文件末尾的孤立指令不会影响执行', async () => {
    const trace = await runPython({
      files: [
        pyFile(`x = 1
print(x)
# @note 这行不会被执行
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('1\n');
    expect(trace.meta.files).toEqual([{ id: 'main.py', path: 'main.py' }]);
    expect(validateTrace(trace)).toEqual([]);
  });
});
