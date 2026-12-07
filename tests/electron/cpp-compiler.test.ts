import { describe, expect, it } from 'vitest';
import { compileCpp, cppCompilerAvailable } from '../../electron/cpp-compiler';

const available = cppCompilerAvailable();

describe.skipIf(!available)('真实 g++ 编译（完整 C++）', () => {
  it('编译并运行带 STL/class/template 的 C++17 程序', async () => {
    const source = [
      '#include <iostream>',
      '#include <vector>',
      '#include <algorithm>',
      'using namespace std;',
      'template <typename T> T twice(T value) { return value * 2; }',
      'class Counter {',
      'public:',
      '  int value = 0;',
      '  void add(int n) { value += n; }',
      '};',
      'int main() {',
      '  vector<int> values = {3, 1, 2};',
      '  sort(values.begin(), values.end());',
      '  Counter counter;',
      '  for (int value : values) counter.add(twice(value));',
      '  cout << counter.value << endl;',
      '  return 0;',
      '}',
    ].join('\n');
    const result = await compileCpp({
      files: [{ id: 'main.cpp', path: 'main.cpp', source }],
      entry: 'main.cpp',
      mode: 'run',
    });
    expect(result.error).toBeUndefined();
    expect(result.ok, result.diagnostics.map((item) => item.message).join('\n')).toBe(true);
    expect(result.output.trim()).toBe('12');
  });

  it('真实 C++ 语法错误能定位到行', async () => {
    const result = await compileCpp({
      files: [{ id: 'main.cpp', path: 'main.cpp', source: 'int main() {\n  std::vector<int> values;\n  return missing_name;\n}\n' }],
      entry: 'main.cpp',
      mode: 'check',
    });
    expect(result.ok).toBe(false);
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(result.diagnostics[0].line).toBeGreaterThanOrEqual(1);
  });
});

describe('强制无编译器门禁（U1 证据用）', () => {
  it('CODEVERSE_FORCE_NO_CXX=1 时报告不可用', () => {
    const previous = process.env.CODEVERSE_FORCE_NO_CXX;
    process.env.CODEVERSE_FORCE_NO_CXX = '1';
    try {
      expect(cppCompilerAvailable()).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.CODEVERSE_FORCE_NO_CXX;
      else process.env.CODEVERSE_FORCE_NO_CXX = previous;
    }
  });
});
