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

describe('D2 矩形容器行遍历', () => {
  it('auto row 是副本，修改不影响矩阵', () => {
    const source = `int main(){
  vector<vector<int>> a(2,vector<int>(3,0));
  a[0][0]=1;
  for(auto row:a){ row[0]=9; }
  cout<<a[0][0];
}`;
    expect(output(source)).toBe('1');
  });

  it('auto& row 引用原行，修改写回', () => {
    const source = `int main(){
  vector<vector<int>> a(2,vector<int>(3,0));
  a[0][0]=1;
  for(auto& row:a){ row[0]=9; row[2]=7; }
  cout<<a[0][0]<<a[0][2]<<a[1][0]<<a[1][2];
}`;
    expect(output(source)).toBe('9797');
  });

  it('const auto& row 可读，写入拒绝', () => {
    const source = `int main(){
  const vector<vector<int>> a(2,vector<int>(3,1));
  int sum=0;
  for(const auto& row:a) sum+=row[0]+row[2];
  cout<<sum;
}`;
    expect(output(source)).toBe('4');

    const write = run(`int main(){
  const vector<vector<int>> a(2,vector<int>(3,1));
  for(const auto& row:a){ row[0]=9; }
}`);
    expect(write.error?.message).toContain('const');
  });

  it('D2-R01 行视图按值复制得到实际内容', () => {
    expect(output(`int main(){
  vector<vector<int>> a(1,vector<int>(2,3));
  for(const auto& row:a){ vector<int> b=row; cout<<b.size()<<b[0]; }
}`)).toBe('23');

    expect(output(`void f(vector<int> b){ cout<<b.size()<<b[0]; }
int main(){ vector<vector<int>> a(1,vector<int>(2,3)); for(const auto& row:a) f(row); }`)).toBe('23');

    expect(output(`int main(){
  vector<vector<int>> a(1,vector<int>(2,3));
  vector<int> b;
  for(const auto& row:a){ b=row; }
  cout<<b.size()<<b[0];
}`)).toBe('23');
  });

  it('D2-R02 行元素引用在父矩阵整体赋值后失效', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(1,vector<int>(2,3));
  for(auto& row:a){
    int& x=row[0];
    a=vector<vector<int>>(1,vector<int>(2,9));
    cout<<"before|";
    x=8;
  }
}`);
    expect(trace.error?.message).toContain('失效');
    expect(trace.error?.line).toBe(10);
    expect(trace.output).toBe('before|');
    expect(trace.meta.completed).toBeFalsy();
  });

  it('D2-R03 const 行的按值元素遍历允许修改副本', () => {
    expect(output(`int main(){
  const vector<vector<int>> a(1,vector<int>(2,3));
  for(const auto& row:a)
    for(auto x:row){ x+=1; cout<<x; }
}`)).toBe('44');

    const byRef = run(`int main(){
  const vector<vector<int>> a(1,vector<int>(2,3));
  for(const auto& row:a)
    for(auto& x:row) x+=1;
}`);
    expect(byRef.error?.message).toContain('const');
  });

  it('嵌套行/元素引用遍历', () => {
    const source = `int main(){
  vector<vector<int>> a(2,vector<int>(3,0));
  for(auto& row:a){
    for(auto& x:row) x=2;
  }
  cout<<a[0][0]<<a[0][1]<<a[1][2];
}`;
    expect(output(source)).toBe('222');
  });

  it('嵌套按值遍历不写回', () => {
    const source = `int main(){
  vector<vector<int>> a(2,vector<int>(3,1));
  for(auto row:a){
    for(auto& x:row) x=9;
  }
  cout<<a[0][0]<<a[1][2];
}`;
    expect(output(source)).toBe('11');
  });

  it('空行与零行', () => {
    expect(output(`int main(){
  vector<vector<int>> a(2,vector<int>(0,0));
  for(auto& row:a) cout<<row.size()<<row.empty();
}`)).toBe('0101');

    expect(output(`int main(){
  vector<vector<int>> a(0,vector<int>(3,0));
  int n=0;
  for(auto& row:a) n++;
  cout<<n;
}`)).toBe('0');
  });

  it('D3 行长度变化和行赋值开始支持', () => {
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(3,0)); for(auto& row:a) row.push_back(1); cout<<a[0].size()<<a[1].size(); }')).toBe('44');
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(3,0)); for(auto& row:a) row.resize(1); cout<<a[0].size()<<a[1].size(); }')).toBe('11');
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(3,0)); for(auto& row:a) row.clear(); cout<<a[0].size()<<a[1].size(); }')).toBe('00');
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(3,1)); a[1]=a[0]; cout<<a[1].size()<<a[1][0]; }')).toBe('31');
  });

  it('行遍历后对象身份与回放状态', () => {
    const trace = run(`int main(){
  vector<vector<int>> a(2,vector<int>(3,1));
  for(auto& row:a){ row[0]=5; }
}`);
    expect(trace.error, trace.error?.message).toBeUndefined();
    const id = variableId(trace, 'a');
    const view = createTraceView(trace);
    let final: Obj | undefined;
    for (let i = trace.steps.length - 1; i >= 0; i -= 1) {
      const object = view.objectAt(i).get(id!);
      if (object) {
        final = object;
        break;
      }
    }
    expect(final?.kind).toBe('matrix');
    expect(final?.rows?.map((row) => row.length)).toEqual([3, 3]);
    expect(final?.rows?.[0][0]).toMatchObject({ k: 'prim', v: '5' });
    expect(final?.rows?.[1][0]).toMatchObject({ k: 'prim', v: '5' });
  });

  it('行 front/back 可写引用', () => {
    expect(output(`int main(){
  vector<vector<int>> a(2,vector<int>(3,0));
  for(auto& row:a){ row.front()=4; row.back()=6; }
  cout<<a[0][0]<<a[0][2]<<a[1][0]<<a[1][2];
}`)).toBe('4646');
  });
});
