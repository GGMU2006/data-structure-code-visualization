import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { createTraceView } from '@shared/trace';
import type { Trace } from '@shared/trace';

const PREAMBLE = `#include <vector>
#include <iostream>
using namespace std;
`;

function run(source: string): Trace {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source: `${PREAMBLE}${source}` }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 8000, maxExecSteps: 200000, timeMs: 8000 },
  });
}

function output(source: string): string {
  const trace = run(source);
  if (trace.error) throw new Error(`${trace.error.message} @${trace.error.line}`);
  return trace.output ?? '';
}

function variableId(trace: Trace, name: string): number | undefined {
  for (let i = trace.steps.length - 1; i >= 0; i -= 1) {
    for (const frame of trace.steps[i].frames) {
      const found = frame.vars.find((item) => item.name === name);
      if (found?.val.k === 'ref') return found.val.id;
    }
  }
  return undefined;
}

describe('vector B 批次：引用、生命周期与失效', () => {
  it('局部 vector 引用与 const 引用', () => {
    expect(output('int main(){ vector<int> a{1,2}; vector<int>& r=a; r[0]=9; r={5,6}; cout<<a[0]<<a[1]; }')).toBe('56');
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(2,1)); vector<vector<int>>& r=a; r[1][1]=8; cout<<a[1][1]; }')).toBe('8');
    expect(output('int main(){ vector<int> a{1}; const vector<int>& r=a; cout<<r[0]; }')).toBe('1');

    const constWrite = run('int main(){ vector<int> a{1}; const vector<int>& r=a; r[0]=9; }');
    expect(constWrite.error?.message).toContain('const');

    const constMatrix = run('int main(){ vector<vector<int>> a(2,vector<int>(2,1)); const vector<vector<int>>& r=a; r[0][0]=9; }');
    expect(constMatrix.error?.message).toContain('const');
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(2,1)); const vector<vector<int>>& r=a; cout<<r[1][0]; }')).toBe('1');
    expect(output('int main(){ vector<int> a{1}; auto& r=a; r[0]=2; vector<int> b{3,4}; r=b; cout<<a[0]<<a[1]; }')).toBe('34');
    const front2d = run('int main(){ vector<vector<int>> a(2,vector<int>(2,1)); cout<<a.front(); }');
    expect(front2d.error?.message).toContain('二维');
  });

  it('引用转发、作用域退出和二维引用整体赋值', () => {
    expect(output(`void add(vector<int>& a){ a[0]++; }
int main(){ vector<int> a{1}; { vector<int>& r=a; add(r); } cout<<a[0]; }`)).toBe('2');

    expect(output(`void f(vector<vector<int>>& a){ vector<vector<int>> b(2,vector<int>(2,3)); a=b; }
int main(){ vector<vector<int>> a(2,vector<int>(2,1)); f(a); cout<<a[0][0]<<a[1][1]; }`)).toBe('33');
  });

  it('front/back 可写引用语义', () => {
    expect(output(`int main(){ vector<int> a{1,2}; a.front()=7; a.back()=8; int& x=a.front(); x=9; cout<<a[0]<<a[1]; }`)).toBe('98');
    expect(output(`int main(){ vector<int> a{1,2}; auto& x=a.front(); x=5; auto& y=a.back(); y=6; cout<<a[0]<<a[1]; }`)).toBe('56');
    expect(output(`int main(){ vector<int> a{1,2}; const int& x=a.front(); cout<<x; }`)).toBe('1');

    const constFront = run('int main(){ const vector<int> a{1,2}; int& x=a.front(); x=9; }');
    expect(constFront.error?.message).toContain('const');
  });

  it('元素引用在 push/pop/resize/clear/整体赋值后失效', () => {
    for (const operation of ['a.push_back(3);', 'a.pop_back();', 'a.resize(3);', 'a.clear();', 'a={4,5,6};']) {
      const trace = run(`int main(){ vector<int> a{1,2}; int& x=a[0]; ${operation} x=9; }`);
      expect(trace.error?.message, operation).toContain('失效');
    }
    for (const operation of ['a.push_back(3);', 'a.pop_back();', 'a.resize(3);', 'a.clear();', 'a={4,5,6};']) {
      const trace = run(`int main(){ vector<int> a{1,2}; int& x=a.front(); ${operation} cout<<x; }`);
      expect(trace.error?.message, operation).toContain('失效');
    }
  });

  it('引用/整体赋值保持对象身份，前进和回退状态正确', () => {
    const trace = run('int main(){ vector<int> a{1,2}; int& x=a[0]; x=7; }');
    expect(trace.error, trace.error?.message).toBeUndefined();
    const id = variableId(trace, 'a');
    expect(id).toBeDefined();
    const view = createTraceView(trace);
    const last = view.objectAt(trace.steps.length - 2);
    const obj = last.get(id!);
    expect(obj?.kind).toBe('vector');
    expect(obj?.elems?.map((item) => (item.k === 'prim' ? item.v : '?'))).toEqual(['7', '2']);
    const states = trace.steps
      .map((_, index) => view.objectAt(index).get(id!))
      .filter((value): value is NonNullable<typeof value> => Boolean(value));
    expect(states[0]?.elems?.map((item) => (item.k === 'prim' ? item.v : '?'))).toEqual(['1', '2']);
    expect(states[states.length - 1]?.elems?.map((item) => (item.k === 'prim' ? item.v : '?'))).toEqual(['7', '2']);

    const refTrace = run('int main(){ vector<int> a{1,2}; vector<int>& r=a; r={5,6}; }');
    expect(refTrace.error, refTrace.error?.message).toBeUndefined();
    const aId = variableId(refTrace, 'a');
    const rId = variableId(refTrace, 'r');
    expect(aId).toBe(rId);
  });

  it('函数返回 vector 值不悬空，返回引用被拒绝', () => {
    const trace = run('vector<int> make(){ vector<int> local{3,4}; return local; } int main(){ vector<int> b=make(); b[0]=9; }');
    expect(trace.error, trace.error?.message).toBeUndefined();
    const localId = variableId(trace, 'local');
    const bId = variableId(trace, 'b');
    expect(localId).toBeDefined();
    expect(bId).toBeDefined();
    expect(localId).not.toBe(bId);

    const returnedRef = run('vector<int>& bad(){ vector<int> local{1}; return local; } int main(){}');
    expect(returnedRef.error?.message).toContain('返回引用');
  });
});
