import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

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

describe('D03 拼接规则只作用于 string', () => {
  it('int 的 a+b>b+a 保持整数比较', () => {
    const trace = run(`${prelude}int main(){ int a=1,b=2; cout << (a+b>b+a); }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('0');
  });

  it('double 的 a+b>b+a 保持浮点比较', () => {
    const trace = run(`${prelude}int main(){ double a=1,b=2; cout << (a+b>b+a); }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('0');
  });

  it('string 比较器仍按拼接规则排序', () => {
    const trace = run(`${prelude}bool cmp(string&a,string&b){return a+b>b+a;} int main(){ vector<string> v; v.push_back("31"); v.push_back("33"); sort(v.begin(),v.end(),cmp); for(string x:v) cout<<x; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('3331');
  });
});
