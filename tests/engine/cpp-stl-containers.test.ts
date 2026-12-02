import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string): string {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin: '',
    language: 'cpp',
    limits: { maxTraceSteps: 8000, maxExecSteps: 300000, timeMs: 8000 },
  });
  if (trace.error) throw new Error(`${trace.error.message} @${trace.error.line}`);
  return trace.output ?? '';
}

describe('课程 STL 容器动画适配', () => {
  it('stack/queue/priority_queue/set', () => {
    const output = run(`#include<bits/stdc++.h>
using namespace std;
int main(){
    stack<int> s; s.push(1); s.push(2); s.push(3);
    cout << s.top() << " " << s.size() << " "; s.pop(); cout << s.top() << "\\n";
    queue<int> q; q.push(10); q.push(20); cout << q.front() << " " << q.back() << " "; q.pop(); cout << q.front() << "\\n";
    priority_queue<int> pq; pq.push(3); pq.push(1); pq.push(5);
    cout << pq.top() << " "; pq.pop(); cout << pq.top() << " " << pq.size() << "\\n";
    set<int> st; st.insert(3); st.insert(1); st.insert(2); st.insert(1);
    for(int x : st) cout << x << " ";
    cout << "|" << st.size() << " " << st.count(2) << " "; st.erase(1); cout << st.count(1) << " " << st.size() << "\\n";
    return 0;
}`);
    expect(output).toContain('3 3 2');
    expect(output).toContain('10 20 20');
    expect(output).toContain('5 3 2');
    expect(output).toContain('1 2 3 |3 1 0 2');
  });
});
