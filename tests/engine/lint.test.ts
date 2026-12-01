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

  it('std::cout 给出明确的 C++ 子集提示而不是泛化 include 错误', () => {
    const source = '#include <iostream>\nint main() { std::cout << 1; return 0; }';
    const diagnostics = lintC({ files: files(source) });
    expect(diagnostics[0].message).toContain('C++ 子集');
    expect(diagnostics[0].message).toContain('iostream');
    const trace = runC({ files: files(source), entry: 'main.c' });
    expect(trace.error?.message).toContain('iostream');
  });

  it('class / using namespace std 也会被拦截', () => {
    expect(lintC({ files: files('class A { int x; };\nint main(){return 0;}') })[0].message).toContain('class');
    expect(lintC({ files: files('using namespace std;\nint main(){return 0;}') })[0].message).toContain('namespace');
  });

  it('本地头文件包含会被预处理并解析', () => {
    const header = { id: 'util.h', path: 'util.h', source: 'int add(int a, int b) { return a + b; }' };
    const main = '#include "util.h"\nint main() { return add(1, 2); }';
    expect(lintC({ files: files(main, [header]), entry: 'main.c' })).toEqual([]);
    const missing = lintC({ files: files('#include "nope.h"\nint main(){return 0;}') });
    expect(missing.length).toBeGreaterThan(0);
  });
});
