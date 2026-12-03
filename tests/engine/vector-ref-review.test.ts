import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { createTraceView } from '@shared/trace';
import type { Trace } from '@shared/trace';

const PREAMBLE = `#include <vector>
#include <iostream>
using namespace std;
`;

function run(source: string, maxTraceSteps?: number): Trace {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source: `${PREAMBLE}${source}` }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: maxTraceSteps ?? 8000, maxExecSteps: 200000, timeMs: 8000 },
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

describe('B01–B05 独立复核回归', () => {
  it('B01 轨迹观察不触发失效引用，完整/截断录制结果一致', () => {
    const source = `int main(){
  vector<int> a{1,2};
  int& x=a[0];
  cout<<"before|";
  a.push_back(3);
  cout<<a.size();
}`;
    const full = run(source);
    expect(full.error, full.error?.message).toBeUndefined();
    expect(full.output).toBe('before|3');
    expect(full.meta.completed).toBe(true);

    const truncated = run(source, 1);
    expect(truncated.error, truncated.error?.message).toBeUndefined();
    expect(truncated.output).toBe('before|3');
    expect(truncated.meta.completed).toBe(true);
  });

  it('B01 真正使用失效引用时保留此前输出、轨迹和 completed=false', () => {
    const trace = run(`int main(){
  vector<int> a{1,2};
  int& x=a[0];
  cout<<"before|";
  a.push_back(3);
  x=9;
}`);
    expect(trace.error?.message).toContain('失效');
    expect(trace.error?.line).toBeGreaterThan(1);
    expect(trace.output).toBe('before|');
    expect(trace.meta.completed).toBeFalsy();
    expect(trace.steps.length).toBeGreaterThan(1);
    const last = trace.steps[trace.steps.length - 1];
    const x = last.frames.flatMap((frame) => frame.vars).find((item) => item.name === 'x');
    expect(x?.val).toMatchObject({ k: 'prim', v: '<失效引用>' });
  });

  it('B02 二维整体赋值后所有别名读取动态尺寸', () => {
    expect(output(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>>& r=a;
  vector<vector<int>> b(2,vector<int>(3,0));
  b[1][0]=7;
  r=b;
  cout<<a[0].size()<<a[1][0]<<r[1][0];
}`)).toBe('377');

    expect(output(`void set(vector<vector<int>>& x){ vector<vector<int>> b(2,vector<int>(3,0)); b[1][0]=7; x=b; }
int main(){ vector<vector<int>> a(2,vector<int>(2,1)); set(a); cout<<a[0].size()<<a[1][0]; }`)).toBe('37');
  });

  it('B03 对元素引用取地址保持原元素别名', () => {
    expect(output(`int main(){ vector<int> a{1,2}; int& x=a[0]; int* p=&x; *p=9; cout<<a[0]<<x<<*p; }`)).toBe('999');
    const constAddress = run(`int main(){ vector<int> a{1}; const int& x=a[0]; int* p=&x; *p=9; }`);
    expect(constAddress.error).toBeDefined();
  });

  it('B04 二维元素引用与一维使用同一失效合同', () => {
    const viaRef = run(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  int& x=a[0][0];
  a=vector<vector<int>>(2,vector<int>(2,3));
  x=9;
  cout<<a[0][0];
}`);
    expect(viaRef.error?.message).toContain('失效');
    expect(viaRef.output).toBe('');

    const viaRefAssign = run(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>>& r=a;
  int& x=a[0][0];
  vector<vector<int>> b(2,vector<int>(2,3));
  r=b;
  x=9;
}`);
    expect(viaRefAssign.error?.message).toContain('失效');
  });

  it('B05 auto& 推导 const，显式非 const 引用仍拒绝', () => {
    expect(output('int main(){ const vector<int> a{1,2}; auto& r=a; cout<<r[0]; }')).toBe('1');
    expect(output('int main(){ const vector<int> a{1,2}; auto& x=a[0]; cout<<x; }')).toBe('1');

    const mutate = run('int main(){ const vector<int> a{1}; auto& r=a; r[0]=9; }');
    expect(mutate.error?.message).toContain('const');

    const explicit = run('int main(){ const vector<int> a{1}; vector<int>& r=a; }');
    expect(explicit.error?.message).toContain('const');
  });

  it('B06 引用派生的指针携带失效版本', () => {
    const trace = run(`int main(){
  vector<int> a{1};
  int& x=a[0];
  int* p=&x;
  a.clear();
  a.push_back(7);
  cout<<*p;
}`);
    expect(trace.error?.message).toContain('失效');
    expect(trace.error?.line).toBe(10);
    expect(trace.output).toBe('');
  });

  it('B07 失效错误定位到实际访问行并保留绑定位置', () => {
    const trace = run(`int main(){
  vector<int> a{1,2};
  int& x=a[0];
  a.push_back(3);
  x=9;
}`);
    expect(trace.error?.message).toContain('失效');
    expect(trace.error?.line).toBe(8);
    expect(trace.error?.hint).toContain('main.cpp:6');
    expect(trace.output).toBe('');
  });

  it('B02/B03 对象身份和回放状态', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>>& r=a;
  vector<vector<int>> b(2,vector<int>(3,0));
  b[1][0]=7;
  r=b;
}`);
    expect(trace.error, trace.error?.message).toBeUndefined();
    const aId = variableId(trace, 'a');
    const rId = variableId(trace, 'r');
    expect(aId).toBe(rId);
    const view = createTraceView(trace);
    const final = view.objectAt(trace.steps.length - 2).get(aId!);
    expect(final?.kind).toBe('matrix');
    expect(final?.rows?.map((row) => row.length)).toEqual([3, 3]);
  });
});
