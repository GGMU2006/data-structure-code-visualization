import { describe, expect, it } from 'vitest';
import { analyzeCppSource } from '@/editor/cppSupport';
import { transformCppStl } from '@engine/cinterp/cppstl';
import { runC } from '@engine/cinterp';

describe('D04 词法保护后的能力判断与转换', () => {
  it('字符串里的 class/deque 不触发真实编译', () => {
    expect(analyzeCppSource('int main(){ cout << "use deque or class Foo"; }').mode).toBe('animate');
  });

  it('注释里的 class/deque/超大数字不触发真实编译', () => {
    const source = `// class Foo deque 123456789012345678\n/* template<typename T> */\nint main(){ return 0; }`;
    expect(analyzeCppSource(source).mode).toBe('animate');
  });

  it('真实代码特征仍然触发降级', () => {
    expect(analyzeCppSource('class Foo {};').mode).toBe('real');
    expect(analyzeCppSource('template<class T> T f(T x){return x;}').mode).toBe('real');
    expect(analyzeCppSource('deque<int> q;').mode).toBe('real');
    expect(analyzeCppSource('int main(){ long long x = 9007199254740993; }').mode).toBe('real');
  });

  it('1.0.12 精确边界：2^53 可动画，2^53+1 走真实编译', () => {
    expect(analyzeCppSource('int main(){ long long x = 9007199254740992; }').mode).toBe('animate');
    expect(analyzeCppSource('int main(){ long long x = 9007199254740993; }').mode).toBe('real');
  });

  it('注释里的 class 不会让原本可转换的 vector 代码提前返回', () => {
    const source = `#include<bits/stdc++.h>
using namespace std;
// class Foo is only a comment
int main(){ vector<int> v; v.push_back(1); for(int x:v) cout << x; }`;
    const transformed = transformCppStl(source);
    expect(transformed).not.toContain('vector<int>');
    const trace = runC({ files: [{ id: 'main.cpp', path: 'main.cpp', source }], entry: 'main.cpp', language: 'cpp' });
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('1');
  });
});
