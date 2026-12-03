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

describe('D1 矩形二维边界', () => {
  it('零行与零列 size/empty', () => {
    expect(output('int main(){ vector<vector<int>> a(0,vector<int>(3,0)); cout<<a.size()<<a.empty(); }')).toBe('01');
    expect(output('int main(){ vector<vector<int>> a(2,vector<int>(0,0)); cout<<a.size()<<a.empty()<<a[0].size()<<a[0].empty(); }')).toBe('20' + '0' + '1');
    expect(output('int main(){ vector<vector<int>> a(2); cout<<a.size()<<a[0].size()<<a[0].empty(); }')).toBe('20' + '1');
  });

  it('行列越界与空行元素访问', () => {
    const row = run('int main(){ vector<vector<int>> a(2,vector<int>(3,0)); cout<<a[2].size(); }');
    expect(row.error?.message).toContain('行下标');

    const col = run('int main(){ vector<vector<int>> a(2,vector<int>(3,0)); cout<<a[0][3]; }');
    expect(col.error?.message).toContain('列下标');

    const emptyCol = run('int main(){ vector<vector<int>> a(2,vector<int>(0,0)); cout<<a[0][0]; }');
    expect(emptyCol.error?.message).toContain('列下标');

    const zeroRows = run('int main(){ vector<vector<int>> a(0,vector<int>(3,0)); cout<<a[0].size(); }');
    expect(zeroRows.error?.message).toContain('行下标');
  });

  it('行列下标副作用只发生一次', () => {
    expect(output(`int main(){
  vector<vector<int>> a(2,vector<int>(3,0));
  a[0][0]=5;
  int i=0,j=0;
  cout<<a[i++][j++]<<i<<j;
  int k=0;
  cout<<"|"<<a[k++].size()<<k;
}`)).toBe('511|31');
  });

  it('不同尺寸整体赋值后尺寸和回放一致', () => {
    const source = `int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>> b(2,vector<int>(3,0));
  b[1][0]=7;
  a=b;
  cout<<a.size()<<a[0].size()<<a[1][0];
}`;
    expect(output(source)).toBe('237');
    const trace = run(source);
    expect(trace.error, trace.error?.message).toBeUndefined();
    const id = variableId(trace, 'a');
    const view = createTraceView(trace);
    const object = view.objectAt(Math.max(0, trace.steps.length - 2)).get(id!);
    expect(object?.rows?.map((row) => row.length)).toEqual([3, 3]);
  });

  it('整体赋值到零行/零列后仍保持边界', () => {
    expect(output(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>> z(0,vector<int>(3,0));
  a=z;
  cout<<a.size()<<a.empty();
}`)).toBe('01');

    const zeroCol = run(`int main(){
  vector<vector<int>> a(2,vector<int>(2,1));
  vector<vector<int>> z(2,vector<int>(0,0));
  a=z;
  cout<<a[0][0];
}`);
    expect(zeroCol.error?.message).toContain('列下标');
  });
});
