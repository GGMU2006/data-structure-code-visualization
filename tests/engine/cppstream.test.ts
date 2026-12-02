import { describe, expect, it } from 'vitest';
import { lintC, runC } from '@engine/cinterp';
import { transformCppStreams } from '@engine/cinterp/cppstream';

function traceOf(source: string, stdin = '') {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    language: 'cpp',
    stdin,
  });
}

function output(trace: ReturnType<typeof runC>): string {
  return trace.steps.map((step) => step.out ?? '').join('');
}

describe('C++ iostream 子集', () => {
  it('支持 using namespace std 与 cout <<', () => {
    const source = [
      '#include <iostream>',
      'using namespace std;',
      'int main() {',
      '  int n = 3;',
      '  cout << "n = " << n << endl;',
      '  return 0;',
      '}',
    ].join('\n');
    const trace = traceOf(source);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(output(trace)).toBe('n = 3\n');
    expect(lintC({ files: [{ id: 'main.cpp', path: 'main.cpp', source }], language: 'cpp' })).toEqual([]);
  });

  it('支持 cin >> 读取整数与字符串', () => {
    const source = [
      '#include <iostream>',
      'using namespace std;',
      'int main() {',
      '  int a;',
      '  int b;',
      '  cin >> a >> b;',
      '  cout << a + b << endl;',
      '  return 0;',
      '}',
    ].join('\n');
    const trace = traceOf(source, '4 7\n');
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(output(trace)).toBe('11\n');
  });

  it('支持字符数组读取与输出，以及 if 内联 cout', () => {
    const source = [
      '#include <iostream>',
      'using namespace std;',
      'int main() {',
      '  char name[32];',
      '  cin >> name;',
      '  if (name[0] != 0) cout << "hi " << name << endl;',
      '  return 0;',
      '}',
    ].join('\n');
    const trace = traceOf(source, 'codeverse\n');
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(output(trace)).toBe('hi codeverse\n');
  });

  it('支持 std::cout 与 char* 输出', () => {
    const source = [
      '#include <iostream>',
      'int main() {',
      '  const char *name = "codeverse";',
      '  std::cout << name << " " << 2 << std::endl;',
      '  return 0;',
      '}',
    ].join('\n');
    const trace = traceOf(source);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(output(trace)).toBe('codeverse 2\n');
  });

  it('cout >> / cin << 给出方向错误提示', () => {
    const coutWrong = traceOf('int main() { int i = 0; cout >> i; return 0; }');
    expect(coutWrong.error?.message).toContain('cout');
    expect(coutWrong.error?.hint).toContain('cin >>');
    const cinWrong = traceOf('int main() { int i = 0; cin << i; return 0; }');
    expect(cinWrong.error?.message).toContain('cin');
  });

  it('行号保持不变，方便断点与动画对齐', () => {
    const source = ['int main() {', '  int x = 1;', '  cout << x << endl;', '  return 0;', '}'].join('\n');
    const transformed = transformCppStreams(source);
    expect(transformed.split('\n')).toHaveLength(source.split('\n').length);
    expect(transformed).toContain('__codeverse_cout(x, "\\n")');
    expect(transformed.split('\n')[2]).toBe('  __codeverse_cout(x, "\\n");');
  });
});
