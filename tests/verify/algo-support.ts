/**
 * 验证测试的公共支撑：执行 C 算法、收集 stdout、统一比较格式。
 */

import { runC } from '@engine/cinterp';
import type { CinterpLimits } from '@engine/cinterp';
import type { AlgorithmMeta } from '@content/catalog/types';
import type { Rng } from './algo-rng';

export interface AlgoCase {
  /** 喂给 runC 的 stdin 文本 */
  input: string;
  /** 期望 stdout（归一化后逐字符比较） */
  expected?: string;
  /** 结构复杂时改用校验函数：返回 null 表示通过，否则返回失败说明 */
  check?: (actual: string) => string | null;
  /** 失败信息里展示的用例说明 */
  label?: string;
  /** 个别用例需要放宽轨迹预算（默认 6000 步会截断输出） */
  limits?: CinterpLimits;
}

export type CaseGen = (rng: Rng) => AlgoCase[];

/** 去掉行尾空白与末尾空行，避免为了 C 的 `printf("%d ")` 尾随空格写死期望。 */
export function normalizeOutput(text: string): string {
  return text
    .split(/\r?\n/u)
    .map((line) => line.replace(/[ \t]+$/u, ''))
    .join('\n')
    .replace(/\n+$/u, '');
}

/**
 * 执行内容里的 C 算法并返回完整 stdout。
 * 引擎同步执行；任何错误（解析 / 越界 / 超时 / 轨迹截断）都直接抛出，
 * 由测试层补上算法 id 与输入上下文。
 */
export function runAlgorithm(meta: AlgorithmMeta, stdin: string, limits?: CinterpLimits): string {
  const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
  const trace = runC({ files, entry: meta.entry, stdin, limits });
  if (trace.error) {
    throw new Error(
      `引擎执行出错：${trace.error.file}:${trace.error.line} ${trace.error.message}`,
    );
  }
  if (trace.meta.truncated) {
    throw new Error('轨迹被截断，stdout 可能不完整（输入规模过大或死循环）');
  }
  let output = '';
  for (const step of trace.steps) {
    if (step.out) output += step.out;
  }
  return output;
}
