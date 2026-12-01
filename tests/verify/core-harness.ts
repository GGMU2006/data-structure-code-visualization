/**
 * verify-core 的运行与断言脚手架。
 *
 * 每个用例都带上「算法 id / 输入 / 期望 / 实际」的完整上下文，
 * 断言失败时这些信息会出现在错误消息里，便于直接定位。
 */

import { expect } from 'vitest';
import { runC } from '@engine/cinterp';
import type { AlgorithmMeta } from '@content/catalog/types';

export interface RunOutcome {
  output: string;
  errorText?: string;
  steps: number;
}

/** 用指定 stdin 跑一条算法，返回拼接后的 stdout。 */
export function runAlgorithmStdin(meta: AlgorithmMeta, stdin: string): RunOutcome {
  const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
  const trace = runC({ files, entry: meta.entry, stdin });
  let output = '';
  for (const step of trace.steps) {
    if (step.out) output += step.out;
  }
  return {
    output,
    errorText: trace.error ? `${trace.error.file}:${trace.error.line} ${trace.error.message}` : undefined,
    steps: trace.steps.length,
  };
}

/** 按行切分 stdout；只去掉末尾的空行（很多算法会以空行结束）。 */
export function splitLines(output: string): string[] {
  const lines = output.split(/\r?\n/u);
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
  return lines;
}

export interface CaseContext {
  meta: AlgorithmMeta;
  /** 用例标签（第几组随机输入） */
  label: string;
  stdin: string;
  /** 完整 stdout */
  out: string;
  /** 分行后的 stdout */
  lines: string[];
}

export interface VerifyCase {
  label: string;
  stdin: string;
  check: (ctx: CaseContext) => void;
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function describe(ctx: CaseContext, label: string, expected: unknown, actual: unknown): string {
  return [
    `算法: ${ctx.meta.id}（${ctx.meta.title}）`,
    `用例: ${ctx.label}${label ? ` · ${label}` : ''}`,
    `输入: ${JSON.stringify(ctx.stdin)}`,
    `期望: ${formatValue(expected)}`,
    `实际: ${formatValue(actual)}`,
    `stdout: ${JSON.stringify(ctx.out)}`,
  ].join('\n');
}

/** 深比较（数组/对象/基本类型）；失败时打印完整上下文。 */
export function assertEqual(ctx: CaseContext, label: string, expected: unknown, actual: unknown): void {
  expect(actual, describe(ctx, label, expected, actual)).toEqual(expected);
}

/** 布尔断言；失败时把「实际」一并打印出来。 */
export function assertTrue(ctx: CaseContext, label: string, condition: boolean, actual: unknown): void {
  expect(condition, describe(ctx, label, true, actual)).toBe(true);
}

/** 依次执行一个算法的全部用例。 */
export function runVerifyCases(meta: AlgorithmMeta, cases: readonly VerifyCase[]): void {
  for (const item of cases) {
    const outcome = runAlgorithmStdin(meta, item.stdin);
    if (outcome.errorText) {
      throw new Error(
        [
          `算法: ${meta.id}（${meta.title}）运行出错`,
          `用例: ${item.label}`,
          `输入: ${JSON.stringify(item.stdin)}`,
          `错误: ${outcome.errorText}`,
        ].join('\n'),
      );
    }
    item.check({
      meta,
      label: item.label,
      stdin: item.stdin,
      out: outcome.output,
      lines: splitLines(outcome.output),
    });
  }
}
