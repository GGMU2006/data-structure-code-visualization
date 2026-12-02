import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string): string {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin: '',
    language: 'cpp',
    limits: { maxTraceSteps: 10000, maxExecSteps: 400000, timeMs: 10000 },
  });
  if (trace.error) throw new Error(`${trace.error.message} @${trace.error.line}`);
  return trace.output ?? '';
}

describe('map/unordered_map/list/set<string>/最小堆', () => {
  it('map 与 unordered_map', () => {
    const output = run(`#include<bits/stdc++.h>
using namespace std;
int main(){
    map<string,int> mp; mp["a"]++; mp["b"] = 2; mp["a"]++;
    cout << mp["a"] << " " << mp["b"] << " " << mp.size() << " " << mp.count("a") << " ";
    mp.erase("a"); cout << mp.count("a") << " " << mp.size() << "\\n";
    unordered_map<int,int> um; um[3] = 9; um[1] = 4; cout << um[3] << " " << um[1] << " " << um.size() << "\\n";
    return 0;
}`);
    expect(output).toContain('2 2 2 1 0 1');
    expect(output).toContain('9 4 2');
  });

  it('set<string> 与 list', () => {
    const output = run(`#include<bits/stdc++.h>
using namespace std;
int main(){
    set<string> st; st.insert("b"); st.insert("a"); st.insert("b");
    for(string x : st) cout << x << " ";
    cout << "|" << st.size() << " " << st.count("a") << " "; st.erase("a"); cout << st.count("a") << "\\n";
    list<int> l; l.push_back(2); l.push_back(3); l.push_front(1); l.pop_front();
    cout << l.front() << " " << l.back() << " " << l.size() << " "; l.pop_back(); cout << l.size() << "\\n";
    return 0;
}`);
    expect(output).toContain('a b |2 1 0');
    expect(output).toContain('2 3 2 1');
  });

  it('最小堆 priority_queue', () => {
    const output = run(`#include<bits/stdc++.h>
using namespace std;
int main(){
    priority_queue<int, vector<int>, greater<int>> pq;
    pq.push(5); pq.push(1); pq.push(3);
    cout << pq.top() << " "; pq.pop(); cout << pq.top() << " " << pq.size() << "\\n";
    return 0;
}`);
    expect(output).toContain('1 3 2');
  });
});
