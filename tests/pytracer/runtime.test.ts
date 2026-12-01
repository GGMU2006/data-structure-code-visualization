import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { validateTrace } from '@shared/trace';
import { resolvePythonRuntime, runPython } from '@engine/pytracer';
import { ensurePythonRuntime, outputOf, pyFile } from './helpers';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

beforeAll(() => {
  ensurePythonRuntime();
}, 600_000);

describe('Python 运行时与多文件', () => {
  it('resolvePythonRuntime 找到 vendor/python', () => {
    const runtime = resolvePythonRuntime();
    expect(runtime.available).toBe(true);
    expect(fs.existsSync(runtime.python)).toBe(true);
    expect(runtime.tracer.endsWith('tracer.py')).toBe(true);
    expect(fs.existsSync(runtime.tracer)).toBe(true);

    const explicit = resolvePythonRuntime(path.join(ROOT, 'vendor', 'python'));
    expect(explicit.python).toBe(runtime.python);
    expect(explicit.available).toBe(true);
  });

  it('运行时版本为 CPython 3.12.10', () => {
    const runtime = resolvePythonRuntime();
    const result = spawnSync(runtime.python, ['-c', 'import sys; print(sys.version.split()[0])'], {
      encoding: 'utf8',
      timeout: 30_000,
    });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('3.12.10');
  });

  it('fetch-python.mjs 幂等：已安装时跳过下载', () => {
    const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'fetch-python.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 120_000,
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('跳过下载');
    expect(result.stdout).toContain('Python 3.12.10');
  });

  it('多文件：entry 指定入口，import 的模块也能被追踪', async () => {
    const trace = await runPython({
      files: [
        { id: 'helper.py', path: 'helper.py', source: 'def add(a, b):\n    return a + b\n' },
        {
          id: 'main.py',
          path: 'main.py',
          source: 'from helper import add\n\nresult = add(1, 2)\nprint(result)\n',
        },
      ],
      entry: 'main.py',
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('3\n');
    expect(trace.meta.files).toEqual([
      { id: 'helper.py', path: 'helper.py' },
      { id: 'main.py', path: 'main.py' },
    ]);
    expect(trace.steps.some((step) => step.file === 'helper.py')).toBe(true);
    expect(trace.steps.some((step) => step.file === 'main.py')).toBe(true);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('多文件：helper.py 中的异常行号与文件 id 正确', async () => {
    const trace = await runPython({
      files: [
        { id: 'helper.py', path: 'helper.py', source: 'def divide(a, b):\n    return a / b\n' },
        {
          id: 'main.py',
          path: 'main.py',
          source: 'from helper import divide\n\nprint(divide(1, 0))\n',
        },
      ],
      entry: 'main.py',
    });

    expect(trace.error?.file).toBe('helper.py');
    expect(trace.error?.line).toBe(2);
    expect(trace.error?.message).toContain('ZeroDivisionError');
    const errorStep = trace.steps[trace.steps.length - 1];
    expect(errorStep.kind).toBe('error');
    expect(errorStep.file).toBe('helper.py');
    expect(errorStep.frames.map((frame) => frame.fn)).toEqual(['<module>', 'divide']);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('坏路径会收敛到临时目录内，不会写到仓库', async () => {
    const trace = await runPython({
      files: [pyFile('print("safe")\n', '../../evil.py')],
    });
    // 文件 id 仍是用户给的，但实际落在临时目录；执行正常且仓库里没有 evil.py
    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('safe\n');
    expect(fs.existsSync(path.join(ROOT, 'evil.py'))).toBe(false);
    expect(validateTrace(trace)).toEqual([]);
  });
});
