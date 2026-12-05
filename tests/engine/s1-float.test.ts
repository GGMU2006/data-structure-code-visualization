import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

describe('S1 浮点格式与容差', () => {
  it('fixed/setprecision 输出按字符比较，数值容差 5e-7（6 位格式舍入）', () => {
    const trace = runC({
      files: [{
        id: 'main.cpp',
        path: 'main.cpp',
        source: `#include <iostream>
#include <iomanip>
using namespace std;
int main(){ double x = 1.0 / 3.0; cout << fixed << setprecision(6) << x << '\\n'; }`,
      }],
      entry: 'main.cpp',
      language: 'cpp',
      limits: { maxTraceSteps: 1000, maxExecSteps: 100000, timeMs: 5000 },
    });
    expect(trace.output?.trim()).toBe('0.333333');
    expect(Math.abs(Number(trace.output?.trim()) - 1 / 3)).toBeLessThanOrEqual(5e-7);
  });
});
