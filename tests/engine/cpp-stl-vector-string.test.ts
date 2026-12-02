import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string, stdin: string): string {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 8000, maxExecSteps: 300000, timeMs: 8000 },
  });
  if (trace.error) throw new Error(`${trace.error.message} @${trace.error.line}`);
  return trace.output ?? '';
}

describe('C++ vector<string> 动画适配', () => {
  it('拼接最大整数', () => {
    const source = `#include<bits/stdc++.h>
using namespace std;
bool cmp(string& a,string &b){ return a + b > b + a; }
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; cin >> n;
    vector<string> a(n);
    for(string &s:a){ cin >> s; }
    sort(a.begin(),a.end(),cmp);
    for(string &s:a){ cout << s; }
    return 0;
}`;
    expect(run(source, '4\n31 33 34 39')).toContain('39343331');
  });
});
