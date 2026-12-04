import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';
import { traceFromNativeSnapshots } from '@engine/native/trace';
import { createTraceView } from '@shared/trace';

function available(command: string): boolean {
  const result = spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 });
  return result.status === 0;
}

const hasTools = available('g++') && available('gdb');

describe.skipIf(!hasTools)('G0 原生 GDB 快照原型', () => {
  it('连续停点能看到 vector、嵌套 vector、pair、map 与精确大整数', () => {
    const source = `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n = 3;
    vector<int> a = {1, 2, 3};
    vector<vector<double>> dp(2, vector<double>(2, 0.5));
    pair<int, string> p = {7, "x"};
    map<string, int> m;
    m["k"] = 9;
    long long big = 9007199254740993LL;
    cout << a[1] << dp[1][1] << p.first << m["k"] << big;
}`;
    const result = probeNative(source, { maxSnapshots: 80 });
    expect(result.stdout.trim()).toBe('20.5799007199254740993');
    expect(result.snapshots.length).toBeGreaterThan(2);
    const text = JSON.stringify(result.snapshots);
    expect(text).toContain('std::vector');
    expect(text).toContain('9007199254740993');
    const snapshot = result.snapshots.find((item) => item.locals.some((local) => local.name === 'big'));
    expect(snapshot).toBeDefined();
    const names = snapshot?.locals.map((local) => local.name) ?? [];
    expect(names).toEqual(expect.arrayContaining(['n', 'a', 'dp', 'p', 'm', 'big']));
    const vector = snapshot?.locals.find((local) => local.name === 'a')?.value;
    expect(vector?.kind).toBe('pretty');
    expect(vector?.children?.map((child) => child.value.value)).toEqual(['1', '2', '3']);
    const dictionary = result.snapshots
      .flatMap((item) => item.locals)
      .find((local) => local.name === 'm' && (local.value.children?.length ?? 0) > 0)?.value;
    expect(dictionary?.kind).toBe('pretty');
    expect(dictionary?.children?.length).toBeGreaterThanOrEqual(2);
    const trace = traceFromNativeSnapshots(result.snapshots, result.stdout);
    expect(trace.steps.length).toBe(result.snapshots.length);
    const view = createTraceView(trace);
    const last = view.objectAt(trace.steps.length - 1);
    const vectorObject = [...last.values()].find(
      (object) => object.type.includes('std::vector') && object.kind === 'array',
    );
    expect(vectorObject?.elems?.map((elem) => (elem.k === 'prim' ? elem.v : ''))).toEqual(['1', '2', '3']);
  }, 30_000);

  it('支持批量 stdin 与真实 stdout', () => {
    const source = `#include <iostream>
using namespace std;
int main() {
    int t;
    cin >> t;
    while (t--) {
        int x;
        cin >> x;
        cout << x * 2 << " ";
    }
}`;
    const result = probeNative(source, { stdin: '3\n1 2 3\n', maxSnapshots: 80 });
    expect(result.stdout.trim()).toBe('2 4 6');
    expect(result.snapshots.length).toBeGreaterThan(0);
  }, 30_000);
});
