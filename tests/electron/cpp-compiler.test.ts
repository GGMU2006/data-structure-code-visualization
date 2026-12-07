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

describe('强制无编译器门禁（U1 证据用，仅 smoke 生效）', () => {
  const withEnv = (values: Record<string, string | undefined>, run: () => void) => {
    const previous: Record<string, string | undefined> = {};
    for (const [key, value] of Object.entries(values)) {
      previous[key] = process.env[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    try {
      run();
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  };

  it('smoke + CODEVERSE_FORCE_NO_CXX=1 时报告不可用', () => {
    withEnv({ CODEVERSE_SMOKE: '1', CODEVERSE_FORCE_NO_CXX: '1' }, () => {
      expect(cppCompilerAvailable()).toBe(false);
    });
  });

  it('非 smoke 时该标志不生效（仍走真实检测）', () => {
    withEnv({ CODEVERSE_SMOKE: '1', CODEVERSE_FORCE_NO_CXX: '1' }, () => {
      expect(cppCompilerAvailable()).toBe(false);
    });
    withEnv({ CODEVERSE_SMOKE: undefined, CODEVERSE_FORCE_NO_CXX: '1' }, () => {
      expect(cppCompilerAvailable()).toBe(available);
    });
  });
});
