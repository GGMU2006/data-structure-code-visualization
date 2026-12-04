import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFunctionDriver } from '@engine/native/function-driver';

function hasGxx(): boolean {
  return spawnSync('g++', ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe.skipIf(!hasGxx())('G0 函数式入口驱动', () => {
  it('为 class Solution + vector<int> 参数生成独立 main 并运行', () => {
    const driver = buildFunctionDriver({
      source: `struct Solution {
    int solve(vector<int>& a) {
        int answer = 0;
        for (int x : a) answer += x;
        return answer;
    }
};`,
      method: 'solve',
      params: [{ type: 'vector<int>', name: 'a' }],
    });
    expect(driver.source).toContain('int main()');
    expect(driver.source).toContain('Solution solver;');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codeverse-driver-'));
    try {
      fs.writeFileSync(path.join(dir, 'main.cpp'), driver.source);
      const compile = spawnSync('g++', ['-std=c++17', '-O0', 'main.cpp', '-o', 'main.exe'], { cwd: dir, encoding: 'utf8' });
      expect(compile.status, compile.stderr).toBe(0);
      const run = spawnSync(path.join(dir, 'main.exe'), [], { cwd: dir, input: '4\n1 2 3 4\n', encoding: 'utf8' });
      expect(run.stdout.trim()).toBe('10');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('为 vector<vector<int>> 参数生成读取代码', () => {
    const driver = buildFunctionDriver({
      source: `struct Solution {
    int solve(vector<vector<int>>& a) {
        return a.size() * 10 + a[0].size();
    }
};`,
      method: 'solve',
      params: [{ type: 'vector<vector<int>>', name: 'a' }],
    });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codeverse-driver-'));
    try {
      fs.writeFileSync(path.join(dir, 'main.cpp'), driver.source);
      const compile = spawnSync('g++', ['-std=c++17', '-O0', 'main.cpp', '-o', 'main.exe'], { cwd: dir, encoding: 'utf8' });
      expect(compile.status, compile.stderr).toBe(0);
      const run = spawnSync(path.join(dir, 'main.exe'), [], { cwd: dir, input: '2 3\n1 2 3\n4 5 6\n', encoding: 'utf8' });
      expect(run.stdout.trim()).toBe('23');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
