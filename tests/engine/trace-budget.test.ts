import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string, stdin: string) {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 10000, maxExecSteps: 400000, timeMs: 10000 },
  });
}

describe('STL 动画轨迹预算', () => {
  it('map / vector<string> / set<string> 不会产生超大轨迹', () => {
    const cases: Array<[string, string]> = [
      [
        `#include<bits/stdc++.h>
using namespace std;
int main(){ int n; cin>>n; map<string,int> mp; for(int i=0;i<n;i++){ string s; cin>>s; mp[s]++; } cout<<mp.size()<<"\\n"; }`,
        '4\napple banana apple pear',
      ],
      [
        `#include<bits/stdc++.h>
using namespace std;
bool cmp(string&a,string&b){ return a+b>b+a; }
int main(){ int n; cin>>n; vector<string> a(n); for(string&s:a){cin>>s;} sort(a.begin(),a.end(),cmp); for(string&s:a){cout<<s;} }`,
        '4\n31 33 34 39',
      ],
      [
        `#include<bits/stdc++.h>
using namespace std;
int main(){ int n; cin>>n; set<string> st; list<int> l; for(int i=0;i<n;i++){ string s; cin>>s; st.insert(s); l.push_back(i); } for(string x:st){cout<<x<<" ";} }`,
        '4\napple banana apple cherry',
      ],
    ];
    for (const [source, stdin] of cases) {
      const trace = run(source, stdin);
      expect(trace.error).toBeUndefined();
      const bytes = JSON.stringify(trace).length;
      // 1M 字符数组会把 IPC 轨迹推到 100MB+，这里锁定在可交互范围。
      expect(bytes).toBeLessThan(12 * 1024 * 1024);
    }
  });
});
