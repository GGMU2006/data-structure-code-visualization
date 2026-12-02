import { describe, expect, it } from 'vitest';
import { lintC, runC } from '@engine/cinterp';

function files(main: string, extra: Array<{ id: string; path: string; source: string }> = []) {
  return [{ id: 'main.c', path: 'main.c', source: main }, ...extra];
}

describe('C/C++ 语法诊断', () => {
  it('合法代码没有诊断', () => {
    expect(lintC({ files: files('int main() { int a = 1; return a; }') })).toEqual([]);
  });

  it('缺少分号能定位到行', () => {
    const diagnostics = lintC({ files: files('int main() {\n  int a = 1\n  return a;\n}') });
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0].line).toBeGreaterThanOrEqual(2);
    expect(diagnostics[0].severity).toBe('error');
  });

  it('C++ 允许 #include <iostream> 与 <cstdio>（不使用 STL）', () => {
    const source = '#include <iostream>\n#include <cstdio>\nint main() { printf("ok\\n"); return 0; }';
    expect(lintC({ files: files(source) })).toEqual([]);
    const trace = runC({ files: files(source), entry: 'main.c' });
    expect(trace.error).toBeUndefined();
  });

  it('std::cout / using namespace std 属于支持范围，不再报错', () => {
    const source = [
      '#include <iostream>',
      'using namespace std;',
      'int main() { std::cout << "ok" << endl; return 0; }',
    ].join('\n');
    expect(lintC({ files: files(source), language: 'cpp' })).toEqual([]);
    const trace = runC({ files: files(source), entry: 'main.c', language: 'cpp' });
    expect(trace.error).toBeUndefined();
    expect(trace.steps.map((step) => step.out ?? '').join('')).toBe('ok\n');
  });

  it('class / template 会被拦截', () => {
    expect(lintC({ files: files('class A { int x; };\nint main(){return 0;}') })[0].message).toContain('class');
    expect(lintC({ files: files('template <typename T>\nT id(T x){ return x; }\nint main(){return 0;}') })[0].message).toContain('模板');
  });

  it('本地头文件包含会被预处理并解析', () => {
    const header = { id: 'util.h', path: 'util.h', source: 'int add(int a, int b) { return a + b; }' };
    const main = '#include "util.h"\nint main() { return add(1, 2); }';
    expect(lintC({ files: files(main, [header]), entry: 'main.c' })).toEqual([]);
    const missing = lintC({ files: files('#include "nope.h"\nint main(){return 0;}') });
    expect(missing.length).toBeGreaterThan(0);
  });
});
