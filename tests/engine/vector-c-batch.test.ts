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

describe('C1 容量、at、reserve', () => {
  it('一段式容量模型：构造/增长/reserve/resize/clear', () => {
    const source = `int main(){
  vector<int> a(2,1);
  cout<<a.size()<<a.capacity();
  a.push_back(2);
  cout<<"|"<<a.size()<<a.capacity();
  a.reserve(10);
  cout<<"|"<<a.capacity();
  a.resize(12);
  cout<<"|"<<a.size()<<a.capacity();
  a.clear();
  cout<<"|"<<a.size()<<a.capacity();
}`;
    expect(output(source)).toBe('22|34|10|1212|012');
  });

  it('二维 capacity 按行数；reserve 不改变 size', () => {
    expect(output(`int main(){ vector<vector<int>> a(2,vector<int>(3,0)); cout<<a.size()<<a.capacity(); a.reserve(5); cout<<"|"<<a.size()<<a.capacity(); }`)).toBe('22|25');
  });

  it('at 读写、边界和 const', () => {
    expect(output('int main(){ vector<int> a{1,2}; a.at(0)=9; int& x=a.at(1); x=8; cout<<a[0]<<a[1]; }')).toBe('98');

    const outOfRange = run('int main(){ vector<int> a{1}; cout<<a.at(2); }');
    expect(outOfRange.error?.message).toContain('越界');

    const constWrite = run('int main(){ const vector<int> a{1}; a.at(0)=9; }');
    expect(constWrite.error?.message).toContain('const');

    const matrixAt = run('int main(){ vector<vector<int>> a(2,vector<int>(2,0)); cout<<a.at(0); }');
    expect(matrixAt.error?.message).toContain('二维');
  });

  it('reserve 改变容量时保守失效，不改变容量时保留引用', () => {
    const changed = run('int main(){ vector<int> a(2,1); int& x=a[0]; a.reserve(10); x=9; }');
    expect(changed.error?.message).toContain('失效');

    expect(output('int main(){ vector<int> a(2,1); int& x=a[0]; a.reserve(2); x=9; cout<<a[0]; }')).toBe('9');
  });

  it('const vector 不能 reserve', () => {
    const trace = run('int main(){ const vector<int> a{1}; a.reserve(3); }');
    expect(trace.error?.message).toContain('const');
  });
});

describe('C2 单元素 insert/erase', () => {
  it('at 参数求值后使用当前长度', () => {
    const source = `int grow(vector<int>& a){ a.resize(2,7); return 1; }
int main(){ vector<int> a{1}; cout<<a.at(grow(a)); }`;
    expect(output(source)).toBe('7');
  });

  it('capacity 不接受参数', () => {
    const trace = run('int main(){ vector<int> a{1}; int x=0; cout<<a.capacity(++x)<<x; }');
    expect(trace.error?.message).toContain('capacity');
  });

  it('insert 返回值与元素移动', () => {
    expect(output(`int main(){
  vector<int> a{1,3};
  cout<<*a.insert(a.begin()+1,2);
  for(int x:a) cout<<x;
}`)).toBe('2123');
  });

  it('erase 返回值与元素移动', () => {
    expect(output(`int main(){
  vector<int> a{1,2,3};
  cout<<*a.erase(a.begin()+1);
  for(int x:a) cout<<x;
}`)).toBe('313');
  });

  it('空 vector insert / erase 边界', () => {
    expect(output('int main(){ vector<int> a; a.insert(a.begin(),7); cout<<a[0]<<a.size(); }')).toBe('71');
    const eraseEmpty = run('int main(){ vector<int> a; a.erase(a.begin()); }');
    expect(eraseEmpty.error).toBeDefined();
  });

  it('insert/erase 位置边界与失效', () => {
    const stalePosition = run('int main(){ vector<int> a{1}; int* p=a.begin(); a.push_back(2); a.insert(p,9); }');
    expect(stalePosition.error?.message).toContain('失效');

    const refInvalid = run('int main(){ vector<int> a{1,2}; int& x=a[0]; a.insert(a.begin(),0); x=9; }');
    expect(refInvalid.error?.message).toContain('失效');

    const badPosition = run('int main(){ vector<int> a{1}; a.insert(a.begin()+3,9); }');
    expect(badPosition.error).toBeDefined();
  });

  it('只接受声明过的单元素重载', () => {
    const insertCount = run('int main(){ vector<int> a{1}; a.insert(a.begin(),2,3); }');
    expect(insertCount.error?.message).toContain('重载');
    const eraseRange = run('int main(){ vector<int> a{1,2}; a.erase(a.begin(),a.end()); }');
    expect(eraseRange.error?.message).toContain('重载');
    const matrix = run('int main(){ vector<vector<int>> a(2,vector<int>(2,0)); a.insert(a.begin(),vector<int>(2,0)); }');
    expect(matrix.error?.message).toContain('二维');
  });

  it('insert/erase 后 size/capacity 与动画状态', () => {
    const trace = run(`int main(){
  vector<int> a(2,1);
  a.reserve(2);
  a.insert(a.begin()+1,9);
  a.erase(a.begin());
}`);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(trace.steps.length).toBeGreaterThan(1);
    const view = createTraceView(trace);
    let id: number | undefined;
    for (const step of trace.steps) {
      for (const frame of step.frames) {
        const found = frame.vars.find((item) => item.name === 'a');
        if (found?.val.k === 'ref') id = found.val.id;
      }
    }
    expect(id).toBeDefined();
    const final = view.objectAt(Math.max(0, trace.steps.length - 2)).get(id!);
    expect(final?.elems?.map((item) => (item.k === 'prim' ? item.v : '?'))).toEqual(['9', '1']);
  });
});
