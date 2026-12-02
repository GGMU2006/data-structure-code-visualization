import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { analyzeCppSource } from '@/editor/cppSupport';

function run(source: string) {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 5000, maxExecSteps: 200000, timeMs: 5000 },
  });
}

const prelude = `#include<bits/stdc++.h>
using namespace std;
`;

describe('D02 string 值/引用/返回语义', () => {
  it('range-for 引用赋值真正写回容器', () => {
    const trace = run(`${prelude}int main(){ vector<string> v; v.push_back("a"); for(string &x:v){ x="zz"; } cout<<v[0]; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('zz');
  });

  it('按值循环不修改原容器', () => {
    const trace = run(`${prelude}int main(){ vector<string> v; v.push_back("a"); for(string x:v){ x="zz"; } cout<<v[0]; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('a');
  });

  it('初始化后再赋值保持复制语义', () => {
    const trace = run(`${prelude}int main(){ string a="ab"; string b="cd"; a=b; cout<<a; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('cd');
  });

  it('返回局部 string 不返回悬空数组指针', () => {
    const trace = run(`${prelude}string f(){ string s="ab"; return s; } int main(){ string a=f(); cout<<a; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('ab');
  });

  it('引用循环的超长赋值在修改容器前拒绝', () => {
    const trace = run(`${prelude}int main(){ vector<string> v; v.push_back("a"); for(string &x:v){ x="${'b'.repeat(64)}"; } cout<<v[0]; }`);
    expect(trace.error?.message).toContain('63 字节');
    expect(trace.output).toBe('');
  });

  it('string 传值函数参数明确降级真实编译器', () => {
    expect(analyzeCppSource('void f(string s){ s="zz"; }').mode).toBe('real');
  });
});
