import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import type { Trace } from '@shared/trace';

const PREAMBLE = `#include <vector>
#include <algorithm>
#include <iostream>
using namespace std;
`;

function run(source: string, maxTraceBytes?: number): Trace {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source: `${PREAMBLE}${source}` }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 8000, maxExecSteps: 200000, timeMs: 8000, maxTraceBytes },
  });
}

function output(source: string): string {
  const trace = run(source);
  if (trace.error) throw new Error(`${trace.error.message} @${trace.error.line}`);
  return trace.output ?? '';
}

describe('vector 独立复核 VFR01–VFR06', () => {
  it('VFR01 引用参数整体赋值保持原对象身份', () => {
    const source = `void f(vector<int>& a){ vector<int> b{8,9}; a=b; }
int main(){ vector<int> a{1,2}; f(a); cout<<a[0]<<a[1]; }`;
    expect(output(source)).toBe('89');

    const braced = `void f(vector<int>& a){ a={8,9}; }
int main(){ vector<int> a{1,2}; f(a); cout<<a[0]<<a[1]; }`;
    expect(output(braced)).toBe('89');

    const nested = `void g(vector<int>& a){ a={4,5}; }
void f(vector<int>& a){ g(a); }
int main(){ vector<int> a{1,2}; f(a); cout<<a[0]<<a[1]; }`;
    expect(output(nested)).toBe('45');

    const matrix = `void f(vector<vector<int>>& a){ vector<vector<int>> b(2,vector<int>(2,7)); a=b; }
int main(){ vector<vector<int>> a(2,vector<int>(2,0)); f(a); cout<<a[0][0]<<a[1][1]; }`;
    expect(output(matrix)).toBe('77');

    const trace = run(`void f(vector<int>& a){ vector<int> b{8,9}; a=b; }
int main(){ vector<int> a{1,2}; f(a); }`);
    const ids = new Set<number>();
    for (const step of trace.steps) {
      for (const frame of step.frames) {
        for (const variable of frame.vars) {
          if (variable.name === 'a' && variable.val.k === 'ref') ids.add(variable.val.id);
        }
      }
    }
    expect(ids.size).toBe(1);
  });

  it('VFR02 const 声明、begin/end 和 sort 不可绕过', () => {
    const localWrite = run('int main(){ const vector<int> a{1,2}; a[0]=9; }');
    expect(localWrite.error?.message).toContain('const');

    const localPush = run('int main(){ const vector<int> a{1}; a.push_back(2); }');
    expect(localPush.error?.message).toContain('const');

    const sortRef = run(`void f(const vector<int>& a){ sort(a.begin(),a.end()); }
int main(){ vector<int> a{2,1}; f(a); }`);
    expect(sortRef.error?.message).toContain('sort');
    expect(sortRef.error?.message).toContain('const');

    const copy = `int main(){ const vector<int> a{1,2}; vector<int> b=a; b[0]=9; cout<<a[0]<<b[0]; }`;
    expect(output(copy)).toBe('19');
  });

  it('VFR03 vector 参数、复制和返回检查实际类型', () => {
    const wrongParam = run(`void f(vector<int>& a){ cout<<a.size(); }
int main(){ vector<vector<int>> a(2,vector<int>(3,0)); f(a); }`);
    expect(wrongParam.error?.message).toContain('vector<vector<int>>');

    const wrongCopy = run('int main(){ vector<vector<int>> a(2,vector<int>(2,0)); vector<int> b=a; }');
    expect(wrongCopy.error?.message).toContain('vector');

    const wrongReturn = run(`vector<int> f(){ vector<vector<int>> a(2,vector<int>(2,0)); return a; }
int main(){ vector<int> b=f(); }`);
    expect(wrongReturn.error?.message).toContain('vector');

    const constBind = run(`void f(vector<int>& a){}
int main(){ const vector<int> a{1}; f(a); }`);
    expect(constBind.error?.message).toContain('const');
  });

  it('VFR04 按值 range-for 每轮读取当前元素', () => {
    const source = `int main(){ vector<int> a{1,2,3};
for(int x:a){ cout<<x; a[1]=9; } }`;
    expect(output(source)).toBe('193');
  });

  it('VFR05 二维构造使用完整行且各行独立', () => {
    const source = `int main(){
  vector<int> row{1,2,3};
  vector<vector<int>> a(2,row);
  for(int j=0;j<3;j++) cout<<a[0][j];
  for(int j=0;j<3;j++) cout<<a[1][j];
}`;
    expect(output(source)).toBe('123123');

    const independent = `int main(){ vector<int> row{1,2,3}; vector<vector<int>> a(2,row); a[0][0]=9; cout<<a[0][0]<<a[1][0]; }`;
    expect(output(independent)).toBe('91');
  });

  it('VFR06 dp[i].size 下标只求值一次并检查边界', () => {
    const source = `int main(){ vector<vector<int>> a(2,vector<int>(3,0));
int i=0; cout<<a[i++].size()<<i; }`;
    expect(output(source)).toBe('31');

    const outOfBounds = run(`int main(){ vector<vector<int>> a(2,vector<int>(3,0)); cout<<a[2].size(); }`);
    expect(outOfBounds.error?.message).toContain('越界');
  });

  it('预算按 UTF-8 序列化体积估算，截断后保留中文输出和完成状态', () => {
    const trace = run('int main(){ cout<<"中文输出"; }', 1);
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('traceBytes');
    expect(trace.meta.completed).toBe(true);
    expect(trace.output).toBe('中文输出');
  });

  it('组合语义：const 复制、二维引用重置、range 引用实时写回', () => {
    const source = `int firstOfCopy(const vector<int>& src){
  vector<int> copy=src;
  copy[0]=9;
  return copy[0]+src[0];
}
void reset(vector<vector<int>>& a){
  vector<vector<int>> b(2, vector<int>(2,3));
  a=b;
}
int main(){
  vector<int> v{1,2,3};
  for(int& x:v){ x+=10; if(x==12) v[2]=99; }
  cout<<firstOfCopy(v)<<":"<<v[0]<<v[1]<<v[2];
  vector<vector<int>> m(2, vector<int>(2,0));
  reset(m);
  cout<<":"<<m[1][1];
}`;
    expect(output(source)).toBe('20:1112109:3');
  });
});
