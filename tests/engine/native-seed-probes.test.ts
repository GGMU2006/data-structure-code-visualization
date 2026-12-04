import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

const SEED_A = `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cout << fixed << setprecision(10);
    while (cin >> n >> m) {
        bool rowIsCorn = (n >= m);
        int A = 4 * max(n, m);
        int B = 4 * min(n, m);
        vector<vector<double>> dp(5, vector<double>(B + 1, 0.0));
        for (int a = 0; a <= A; ++a) {
            int row = a % 5;
            int firstB = (4 - a % 4) % 4;
            for (int b = firstB; b <= B; b += 4) {
                int corn = rowIsCorn ? a : b;
                int grape = rowIsCorn ? b : a;
                if (corn == 0) {
                    dp[row][b] = (grape > 0 ? 1.0 : 0.0);
                    continue;
                }
                if (grape == 0) {
                    dp[row][b] = 0.0;
                    continue;
                }
                double sum = 0.0;
                int cnt = 0;
                for (int k = 0; k <= 4; ++k) {
                    int other = 4 - k;
                    if (a >= k && b >= other) {
                        sum += dp[(a - k) % 5][b - other];
                        ++cnt;
                    }
                }
                dp[row][b] = sum / cnt;
            }
        }
        cout << dp[A % 5][B] << '\\n';
    }
    return 0;
}`;

const SEED_C = `#include<bits/stdc++.h>
using namespace std;
bool cmp(string& a,string &b){
    return a + b > b + a;
}
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<string> a(n);
    for(string &s:a){
        cin >> s;
    }
    sort(a.begin(),a.end(),cmp);
    for(string &s:a){
        cout << s;
    }
}`;

const SEED_B = `#include<bits/stdc++.h>
using namespace std;
int main(){
    int T;
    cin >> T;
    for(int ca = 0;ca < T;ca++){
        long long A;
        cin >> A;
        long long ans = 0;
        string s = to_string(A);
        for(char c:s){
            ans += c - '0';
        }
        long long n = A - s.size();
        int x = A % 1000;
        vector<int> pos(1000,-1);
        vector<long long> presum(1,0);
        while(presum.size() <= n && pos[x] == -1){
            pos[x] = presum.size() - 1;
            int d = (x / 100 + x / 10 % 10) * (x % 10) % 10;
            presum.push_back(presum.back() + d);
            x = (x % 100) * 10 + d;
        }
        int k = presum.size() - 1;
        if(n <= k){
            ans += presum[k];
        }
        else{
            long long start = pos[x];
            long long len = k - start;
            long long res = n - start;
            long long count = res / len;
            long long remain = res % len;
            long long headsum = presum[start];
            long long cyclesum = presum[k] - presum[start];
            long long remainsum = presum[start + remain] - presum[start];
            ans += headsum + count * cyclesum + remainsum;
        }
        cout << "case #" << ca << ":\\n" << ans << '\\n';
    }
    return 0;
}`;

describe.skipIf(!(has('g++') && has('gdb')))('G0 seed probes', () => {
  it('seed A', () => {
    const result = probeNative(SEED_A, { stdin: '1 1\n', maxSnapshots: 80 });
    expect(result.stdout.trim()).toBe('0.2000000000');
    const prettyDp = result.snapshots
      .flatMap((item) => item.locals)
      .find((local) => local.name === 'dp' && local.value.children?.length === 5)?.value;
    expect(prettyDp?.kind).toBe('pretty');
    expect(prettyDp?.children?.length).toBe(5);
  }, 60_000);

  it('seed C：连续 3 次稳定取到构造后的 3 个字符串', () => {
    for (let run = 0; run < 3; run += 1) {
      const result = probeNative(SEED_C, { stdin: '3\n31 33 34\n', maxSnapshots: 80 });
      expect(result.stdout.trim()).toBe('343331');
      const prettyA = result.snapshots
        .flatMap((item) => item.locals)
        .find(
          (local) =>
            local.name === 'a' &&
            local.value.kind === 'pretty' &&
            local.value.children?.length === 3 &&
            local.value.truncatedChildren === false &&
            local.value.children.every((child) => /\d/.test(String(child.value.display ?? ''))) &&
            local.value.children.some((child) => String(child.value.display ?? '').includes('31')),
        )?.value;
      expect(prettyA?.kind).toBe('pretty');
      const values = (prettyA?.children ?? [])
        .map((child) => String(child.value.value ?? child.value.display ?? '').replace(/^"|"$/g, ''))
        .sort();
      expect(values).toEqual(['31', '33', '34']);
      const comparator = result.snapshots.find((item) => item.function === 'cmp');
      expect(comparator?.locals.map((local) => local.name)).toEqual(expect.arrayContaining(['a', 'b']));
    }
  }, 120_000);

  it('seed B: string + vector<long long> + 超 2^53 精确值', () => {
    const result = probeNative(SEED_B, { stdin: '3\n100\n1234\n9007199254740993\n', maxSnapshots: 120 });
    expect(result.stdout.trim().replaceAll('\r\n', '\n')).toBe('case #0:\n1\ncase #1:\n10\ncase #2:\n110');
    const flat = result.snapshots.flatMap((item) => item.locals);
    expect(flat.some((local) => local.name === 'A' && local.value.value === '9007199254740993')).toBe(true);
    expect(flat.some((local) => local.name === 'presum' && local.value.kind === 'pretty')).toBe(true);
    expect(flat.some((local) => local.name === 's' && String(local.value.display ?? '').includes('9007199254740993'))).toBe(true);
  }, 60_000);
});
