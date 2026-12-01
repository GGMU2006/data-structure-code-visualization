/**
 * tests/pytracer 的公共辅助：
 * - 确保 vendor/python 里的 CPython 运行时可用（首次缺失时执行 scripts/fetch-python.mjs）；
 * - 轨迹读取小工具（输出拼接、变量查找、最终对象表）。
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Obj, Step, Trace, Val } from '../../shared/trace';
import { createTraceView } from '../../shared/trace';
import { resolvePythonRuntime } from '../../engine/pytracer';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export function ensurePythonRuntime(): void {
  if (resolvePythonRuntime().available) return;
  const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'fetch-python.mjs')], {
    cwd: ROOT,
    stdio: 'inherit',
    timeout: 600_000,
  });
  if (result.status !== 0) {
    throw new Error('无法下载 Python 运行时，请手动执行：node scripts/fetch-python.mjs');
  }
  if (!resolvePythonRuntime().available) {
    throw new Error('Python 运行时仍不可用，请检查 vendor/python/python.exe');
  }
}

export function pyFile(source: string, id = 'main.py'): { id: string; path: string; source: string } {
  return { id, path: id, source };
}

/** 轨迹里的全部输出（按步拼接） */
export function outputOf(trace: Trace): string {
  return trace.steps.map((step) => step.out ?? '').join('');
}

export function moduleVars(step: Step): Record<string, Val> {
  const vars: Record<string, Val> = {};
  for (const item of step.frames[0]?.vars ?? []) vars[item.name] = item.val;
  return vars;
}

export function lastModuleVars(trace: Trace): Record<string, Val> {
  return moduleVars(trace.steps[trace.steps.length - 1]);
}

/** 在整条轨迹里找某个变量（取最后一次出现），用于断言最终值 */
export function findVar(trace: Trace, name: string): Val | undefined {
  for (let index = trace.steps.length - 1; index >= 0; index -= 1) {
    const step = trace.steps[index];
    for (const item of step.frames[0]?.vars ?? []) {
      if (item.name === name) return item.val;
    }
  }
  return undefined;
}

export function finalObjects(trace: Trace): ReadonlyMap<number, Obj> {
  return createTraceView(trace).objectAt(trace.steps.length - 1);
}

export function objectOfVar(trace: Trace, name: string): Obj | undefined {
  const val = findVar(trace, name);
  if (val?.k !== 'ref') return undefined;
  return finalObjects(trace).get(val.id);
}

/** 遍历全轨迹中出现过的对象（去重，取最后一次出现的版本） */
export function allObjects(trace: Trace): ReadonlyMap<number, Obj> {
  return finalObjects(trace);
}

export function primValue(val: Val | undefined): string | undefined {
  return val?.k === 'prim' ? val.v : undefined;
}
