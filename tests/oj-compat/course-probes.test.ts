import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { COURSE_PROBES } from './probes';

function hasGxx(): boolean {
  return spawnSync('g++', ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe.skipIf(!hasGxx())('G0 60 份课程程序执行基线', () => {
  it('全部程序用 GNU C++17 编译并运行默认输入', () => {
    expect(COURSE_PROBES).toHaveLength(60);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codeverse-probes-'));
    const failures: Array<{ id: string; stage: string; message: string }> = [];
    try {
      for (const probe of COURSE_PROBES) {
        const sourcePath = path.join(dir, 'main.cpp');
        const exePath = path.join(dir, 'main.exe');
        fs.writeFileSync(sourcePath, probe.files[probe.entry] ?? '');
        const compile = spawnSync('g++', ['-std=c++17', '-O0', '-g', 'main.cpp', '-o', 'main.exe'], {
          cwd: dir,
          encoding: 'utf8',
          timeout: 20_000,
        });
        if (compile.status !== 0) {
          failures.push({ id: probe.id, stage: 'compile', message: (compile.stderr || compile.stdout).slice(0, 500) });
          continue;
        }
        const run = spawnSync(exePath, [], {
          cwd: dir,
          input: probe.stdin,
          encoding: 'utf8',
          timeout: 10_000,
        });
        if (run.status !== 0) {
          failures.push({ id: probe.id, stage: 'run', message: (run.stderr || run.stdout).slice(0, 500) });
          continue;
        }
        const expected = (probe.expectedOutput ?? '')
          .split(/\r?\n/)
          .map((line) => line.trimEnd())
          .join('\n')
          .trim();
        const actual = (run.stdout ?? '')
          .split(/\r?\n/)
          .map((line) => line.trimEnd())
          .join('\n')
          .trim();
        if (actual !== expected) {
          failures.push({ id: probe.id, stage: 'output', message: `expected ${expected.slice(0, 120)} / actual ${actual.slice(0, 120)}` });
        }
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
  }, 180_000);
});
