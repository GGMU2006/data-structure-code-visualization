import { describe, expect, it } from 'vitest';
import { runC } from '../../engine/cinterp';
import { validateTrace } from '../../shared/trace';

function run(source: string, stdin = '', limits = {}) {
  return runC({ files: [{ id: 'main.c', path: 'main.c', source }], stdin, limits });
}

function expectRuntimeError(source: string, messagePart?: string, extraFiles?: Array<{ id: string; path: string; source: string }>) {
  const trace =
    extraFiles === undefined
      ? run(source)
      : runC({ files: [{ id: 'main.c', path: 'main.c', source }, ...extraFiles] });
  expect(trace.error).toBeDefined();
  expect(trace.error?.message.length).toBeGreaterThan(0);
  expect(trace.error?.hint?.length ?? 0).toBeGreaterThan(0);
  if (messagePart) expect(trace.error?.message).toContain(messagePart);
  expect(trace.steps.length).toBeGreaterThan(0);
  expect(validateTrace(trace)).toEqual([]);
  return trace;
}

describe('cinterp 运行时错误', () => {
  it('数组下标越界读', () => {
    const trace = expectRuntimeError('int main() {\n  int a[2] = {1, 2};\n  int x = a[2];\n  return x;\n}', '数组下标越界');
    expect(trace.error?.line).toBe(3);
  });

  it('数组下标越界写', () => {
    expectRuntimeError('int main() { int a[2]; a[2] = 1; return 0; }', '数组下标越界');
  });

  it('负下标', () => {
    expectRuntimeError('int main() { int a[2] = {1,2}; int i = -1; return a[i]; }', '数组下标越界');
  });

  it('空指针解引用', () => {
    expectRuntimeError('int main() { int *p = 0; *p = 1; return 0; }', '空指针解引用');
  });

  it('空指针访问结构体成员', () => {
    expectRuntimeError(
      'struct Node { int val; struct Node *next; }; int main() { struct Node *p = 0; return p->val; }',
      '空指针',
    );
  });

  it('整数除以零', () => {
    expectRuntimeError('int main() { int x = 1 / 0; return x; }', '整数除以零');
  });

  it('整数取模为零', () => {
    expectRuntimeError('int main() { int x = 1 % 0; return x; }', '取模');
  });

  it('重复 free', () => {
    expectRuntimeError(
      'int main() { int *p = (int *)malloc(4); free(p); free(p); return 0; }',
      '重复释放',
    );
  });

  it('use-after-free', () => {
    expectRuntimeError(
      'int main() { int *p = (int *)malloc(4); *p = 1; free(p); return *p; }',
      '已释放',
    );
  });

  it('free 栈内存', () => {
    expectRuntimeError('int main() { int x = 1; free(&x); return 0; }', 'free 了非堆内存');
  });

  it('delete 非 new 内存', () => {
    expectRuntimeError(
      'int main() { int *p = (int *)malloc(4); delete p; return 0; }',
      'delete 了非 new 分配的内存',
    );
  });

  it('字符串写入越界', () => {
    expectRuntimeError('int main() { char s[3]; strcpy(s, "abcdef"); return 0; }', '越界');
  });
});

describe('cinterp 不支持的语法', () => {
  it('goto', () => {
    expectRuntimeError('int main() { goto end; end: return 0; }', '暂不支持 goto');
  });

  it('goto 标签', () => {
    expectRuntimeError('int main() { label: return 0; }', '标签');
  });

  it('函数指针', () => {
    expectRuntimeError('int main() { int (*f)(int); return 0; }', '函数指针');
  });

  it('位域', () => {
    expectRuntimeError('struct S { int a : 3; }; int main() { return 0; }', '位域');
  });

  it('变长数组', () => {
    expectRuntimeError('int main() { int n = 5; int a[n]; return 0; }', '变长数组');
  });

  it('可变参数自定义函数', () => {
    expectRuntimeError('int sum(int n, ...) { return n; } int main() { return sum(1); }', '可变参数');
  });

  it('switch 范围 case', () => {
    expectRuntimeError('int main() { int x = 3; switch (x) { case 1 ... 5: return 1; } return 0; }', '范围 case');
  });

  it('C++ class', () => {
    expectRuntimeError('class A { int x; }; int main() { return 0; }', 'class');
  });

  it('C++ template', () => {
    expectRuntimeError('template <typename T> T id(T x) { return x; } int main() { return 0; }', 'template');
  });

  it('union', () => {
    expectRuntimeError('union U { int a; float b; }; int main() { return 0; }', 'union');
  });

  it('多字符字面量', () => {
    expectRuntimeError("int main() { int x = 'ab'; return x; }", '多字符');
  });

  it('C++ STL', () => {
    expectRuntimeError('int main() { std::deque<int> d; return 0; }', 'STL');
  });

  it('C++ 模板容器', () => {
    const trace = run('int main() { vector<vector<int>> v(2, vector<int>(3, 0)); v[0][1] = 7; return 0; }');
    expect(trace.error?.message).toBeUndefined();
  });

  it('C++ 引用声明', () => {
    const trace = expectRuntimeError('int& bad() { int x = 1; return x; } int main() { bool flag = true; return flag ? 0 : 1; }', '引用');
    expect(trace.meta.language).toBe('cpp');
  });

  it('void 变量', () => {
    expectRuntimeError('int main() { void x; return 0; }', 'void');
  });
});

describe('cinterp 编译/链接错误', () => {
  it('缺少 main', () => {
    const trace = run('int helper() { return 1; }');
    expect(trace.error?.message).toContain('main');
    expect(trace.steps.length).toBeGreaterThan(0);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('语法错误', () => {
    const trace = run('int main( { return 0; }');
    expect(trace.error).toBeDefined();
    expect(trace.steps.length).toBe(1);
    expect(trace.steps[0].kind).toBe('error');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('未定义的变量', () => {
    expectRuntimeError('int main() { return x; }', '未定义的标识符');
  });

  it('未定义的函数', () => {
    expectRuntimeError('int main() { return foo(1); }', '未定义的函数');
  });

  it('缺少被 include 的本地文件', () => {
    expectRuntimeError('#include "missing.h"\nint main() { return 0; }', '找不到被包含的文件');
  });

  it('#include 循环', () => {
    const trace = runC({
      files: [
        { id: 'main.c', path: 'main.c', source: '#include "a.h"\nint main() { return 0; }' },
        { id: 'a.h', path: 'a.h', source: '#include "main.c"\n' },
      ],
    });
    expect(trace.error?.message).toContain('循环');
  });

  it('错误的 entry 文件', () => {
    const trace = runC({
      files: [{ id: 'main.c', path: 'main.c', source: 'int main() { return 0; }' }],
      entry: 'nope.c',
    });
    expect(trace.error).toBeDefined();
    expect(trace.error?.message).toContain('入口文件');
  });
});
