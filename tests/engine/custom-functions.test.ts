import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

describe('编辑器的自定义函数支持', () => {
  it('函数定义、原型调用和返回值都能被动画解释器执行', () => {
    const trace = runC({
      files: [{
        id: 'main.cpp',
        path: 'main.cpp',
        source: `#include <iostream>
using namespace std;
int add(int a, int b);
int twice(int x) {
    return add(x, x);
}
int add(int a, int b) {
    return a + b;
}
int main() {
    cout << twice(7) << endl;
    return 0;
}
`,
      }],
      entry: 'main.cpp',
      stdin: '',
      language: 'cpp',
    });
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('14\n');
    expect(trace.steps.some((step) => step.kind === 'end')).toBe(true);
  });
});
