import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string, stdin: string): string {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 6000, maxExecSteps: 200000, timeMs: 6000 },
  });
  if (trace.error) throw new Error(`${trace.error.message} @${trace.error.line}`);
  return trace.output ?? '';
}

describe('C++ string/vector 动画适配', () => {
  it('递归 string + substr + concat + compare', () => {
    const source = `#include<bits/stdc++.h>
using namespace std;
string normalize(const string& s,size_t start,size_t len){
    if(len == 1||len % 2 == 1){ return s.substr(start,len); }
    size_t half = len / 2;
    string left = normalize(s,start,half);
    string right = normalize(s,start + half,half);
    if(left < right){ swap(left,right); }
    return left + right;
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string a,b; cin >> a >> b;
    string resa = normalize(a,0,a.size());
    string resb = normalize(b,0,b.size());
    if(resa == resb){ cout << "Yes" << endl; } else { cout << "No" << endl; }
    return 0;
}`;
    expect(run(source, 'aaba abaa')).toContain('Yes');
    expect(run(source, 'aabb abab')).toContain('No');
  });

  it('vector<long long> + sort + range for', () => {
    const source = `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; cin >> n;
    vector<long long> c(n);
    for (int i = 1; i <= n; ++i) {
        long long a; cin >> a;
        long long offset = 1LL * i * (i + 1) / 2 - 1;
        c[i - 1] = a - offset;
    }
    sort(c.begin(), c.end());
    long long median = c[n / 2];
    long long answer = 0;
    for (long long value : c) { answer += abs(value - median); }
    cout << answer << '\\n';
    return 0;
}`;
    expect(run(source, '3\n8626928508 565605673 8384653443')).toContain('8061322837');
  });
});
