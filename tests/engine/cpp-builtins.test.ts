import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string): string {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin: '',
    language: 'cpp',
  });
  expect(trace.error).toBeUndefined();
  return trace.output ?? '';
}

describe('C++ 数学与流格式子集', () => {
  it('sqrt/log/pow/min/max 和 M_PI 可执行', () => {
    expect(
      run(`#include <bits/stdc++.h>
using namespace std;
int main() {
  cout << sqrt(16.0) << " " << log(1.0) << " " << pow(2.0, 3.0) << "\\n";
  cout << min(3, 5) << " " << max(3, 5) << " " << M_PI << "\\n";
  return 0;
}`),
    ).toContain('4 0 8');
  });

  it('fixed/setprecision 不会被当成变量', () => {
    const output = run(`#include <iostream>
#include <iomanip>
using namespace std;
int main() {
  double x = 2.0;
  cout << fixed << setprecision(3) << x << "\\n";
  return 0;
}`);
    expect(output).toContain('2.000');
  });
});
