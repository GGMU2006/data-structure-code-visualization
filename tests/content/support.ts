import { runC } from '@engine/cinterp';
import type { AlgorithmMeta } from '@content/catalog/types';
import type { Trace } from '@shared/trace';

export interface RunResult {
  trace: Trace;
  output: string;
}

export function normalizeOutput(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+$/u, ''))
    .join('\n')
    .replace(/\n+$/u, '');
}

export function defaultInput(meta: AlgorithmMeta): string {
  if (!meta.input || meta.input.presets.length === 0) return '';
  const index = meta.input.defaultIndex ?? 0;
  return meta.input.presets[Math.min(index, meta.input.presets.length - 1)].text;
}

export function runAlgorithm(meta: AlgorithmMeta): RunResult {
  const files = Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source }));
  const trace = runC({ files, entry: meta.entry, stdin: defaultInput(meta) });
  let output = '';
  for (const step of trace.steps) {
    if (step.out) output += step.out;
  }
  return { trace, output };
}
