import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { createTraceView } from '@shared/trace';
import type { Obj, Trace } from '@shared/trace';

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

function allObjects(trace: Trace, name: string): Obj[] {
  const id = variableId(trace, name);
  if (id === undefined) return [];
  const view = createTraceView(trace);
  const objects: Obj[] = [];
  for (let i = 0; i < trace.steps.length; i += 1) {
    const object = view.objectAt(i).get(id);
    if (object) objects.push(object);
  }
  return objects;
}

describe('D3 不规则行与行长度变化', () => {
  it('三行不同长度共存，回放显示真实长度', () => {
    const trace = run(`int main(){
  vector<vector<int>> a;
  a.push_back(vector<int>());
  a.push_back(vector<int>(2,1));
  a.push_back(vector<int>(1,3));
  a[1][1]=2;
  cout<<a.size()<<a[0].size()<<a[1].size()<<a[2].size();
}`);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(trace.output).toBe('3021');
    const objects = allObjects(trace, 'a');
    const final = objects[objects.length - 1];
    expect(final.rows?.map((row) => row.length)).toEqual([0, 2, 1]);
    expect(final.rows?.[1][1]).toMatchObject({ k: 'prim', v: '2' });
    expect(final.rowIds).toHaveLength(3);
  });

  it('行赋值保持行 id，旧元素引用失效，其他行不受影响', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(3,vector<int>(1,0));
  int& old=a[1][0];
  int& other=a[0][0];
  vector<int> r{7,8};
  a[1]=r;
  cout<<a[1].size()<<a[1][0]<<a[0][0];
  old=9;
}`);
    expect(trace.error?.message).toContain('失效');
    expect(trace.error?.line).toBe(11);
    expect(trace.output).toBe('270');
    const objects = allObjects(trace, 'a');
    const first = objects[0];
    const final = objects[objects.length - 1];
    expect(final.rows?.map((row) => row.length)).toEqual([1, 2, 1]);
    expect(final.rowIds?.[0]).toBe(first.rowIds?.[0]);
    expect(final.rowIds?.[1]).toBe(first.rowIds?.[1]);
  });

  it('行 push/resize/clear 只改变该行，其他行引用保持有效', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(2,vector<int>(3,1));
  int& x=a[0][0];
  a[1].push_back(9);
  a[1].resize(1);
  a[1].clear();
  x=5;
  cout<<a[0][0]<<a[1].size()<<a[0].size();
}`);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(trace.output).toBe('503');
    const final = allObjects(trace, 'a').at(-1)!;
    expect(final.rows?.map((row) => row.length)).toEqual([3, 0]);
  });

  it('复制矩阵和追加行都深复制', () => {
    expect(output(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>> b=a;
  b[0].push_back(9);
  a.push_back(a[0]);
  a[2][0]=5;
  cout<<a[0].size()<<a[2].size()<<a[0][0]<<a[2][0]<<b[0].size();
}`)).toBe('22153');
  });

  it('外层 clear 结束行生命周期，旧引用不能继续使用', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  int& x=a[0][0];
  a.clear();
  cout<<a.size();
  x=9;
}`);
    expect(trace.error?.message).toMatch(/失效|释放/);
    expect(trace.output).toBe('0');
    const final = allObjects(trace, 'a').at(-1)!;
    expect(final.rows).toEqual([]);
    expect(final.rowIds).toEqual([]);
  });

  it('元素预算按各行真实长度求和', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(1,vector<int>(10000,0));
  a.push_back(vector<int>(1,1));
}`);
    expect(trace.error?.message).toContain('10000');
  });

  it('DE02 二维 resize 使用填充行', () => {
    expect(output(`int main(){
  vector<vector<int>> a;
  a.resize(2,vector<int>(1,2));
  cout<<a.size()<<a[0][0]<<a[1][0];
}`)).toBe('222');
  });

  it('DE03 行引用赋值同样受矩阵总预算约束', () => {
    const local = run(`int main(){
  vector<vector<int>> a(2,vector<int>(5000,0));
  vector<int> big(6000,1);
  vector<int>& r=a[0];
  r=big;
}`);
    expect(local.error?.message).toContain('10000');
    const param = run(`void f(vector<int>& x){ vector<int> big(6000,1); x=big; }
int main(){ vector<vector<int>> a(2,vector<int>(5000,0)); f(a[0]); }`);
    expect(param.error?.message).toContain('10000');
  });

  it('创建→行修改→追加→清空回放状态', () => {
    const trace = run(`int main(){
  vector<vector<int>> a;
  a.push_back(vector<int>(1,1));
  a[0].push_back(2);
  a.push_back(vector<int>(2,3));
  a.clear();
}`);
    expect(trace.error, trace.error?.message).toBeUndefined();
    const states = allObjects(trace, 'a').map((object) => object.rows?.map((row) => row.length));
    expect(states).toContainEqual([1]);
    expect(states).toContainEqual([2]);
    expect(states).toContainEqual([2, 2]);
    expect(states).toContainEqual([]);
  });
});
