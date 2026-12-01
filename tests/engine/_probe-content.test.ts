import { describe, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runC } from '../../engine/cinterp';
import { validateTrace } from '../../shared/trace';

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name === 'main.c') out.push(full);
  }
  return out;
}

function readPreset(metaPath: string): string {
  try {
    const text = fs.readFileSync(metaPath, 'utf8');
    const match = /text:\s*'((?:[^'\\]|\\.)*)'/.exec(text);
    if (!match) return '';
    return match[1]
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\'/g, "'")
      .replace(/\\\\/g, '\\');
  } catch {
    return '';
  }
}

describe('probe content algorithms', () => {
  it('runs every content algorithm', () => {
    const root = path.resolve(__dirname, '../../content/algorithms');
    const files = walk(root);
    const failures: Array<{ file: string; error: string }> = [];
    let ok = 0;
    let maxSteps = 0;
    for (const file of files) {
      const source = fs.readFileSync(file, 'utf8');
      const id = path.relative(root, file).replace(/\\/g, '/');
      const stdin =
        readPreset(path.join(path.dirname(file), 'meta.ts')) ||
        (id.includes('level-order') ? '1 2 -1 -1 3 -1 -1' : id.includes('huffman') ? '3\n5 2 7' : '');
      const trace = runC({ files: [{ id, path: id, source }], stdin });
      const issues = validateTrace(trace);
      if (trace.error || issues.length > 0) {
        failures.push({ file: id, error: trace.error ? `${trace.error.line}: ${trace.error.message}` : issues.join('; ') });
      } else {
        ok += 1;
        maxSteps = Math.max(maxSteps, trace.steps.length);
      }
    }
    console.log(`content algorithms: ok=${ok} fail=${failures.length} total=${files.length} maxSteps=${maxSteps}`);
    for (const failure of failures.slice(0, 60)) console.log('FAIL', failure.file, failure.error);
  });
});
