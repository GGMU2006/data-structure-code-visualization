import type { ProblemSolution } from './types';

/** 算法分析 1040 中可用标准做法独立实现的参考代码（H/I 为研究型题，暂未附）。 */
export const ECNU1040_SOLUTIONS: Record<string, ProblemSolution> = {
  'eoj1040-a': {
    code: `#include <iostream>
#include <set>
using namespace std;

void print(const set<int>& s) {
    cout << "{";
    bool first = true;
    for (int x : s) {
        if (!first) cout << ",";
        cout << x;
        first = false;
    }
    cout << "}\\n";
}

int main() {
    int n, m;
    cin >> n >> m;
    set<int> a, b, c, d, e;
    for (int i = 0; i < n; ++i) { int x; cin >> x; a.insert(x); }
    for (int i = 0; i < m; ++i) { int x; cin >> x; b.insert(x); }
    for (int x : a) if (b.count(x)) c.insert(x);
    for (int x : a) d.insert(x);
    for (int x : b) d.insert(x);
    for (int x : a) if (!b.count(x)) e.insert(x);
    print(c); print(d); print(e);
    return 0;
}`,
  },
  'eoj1040-b': {
    code: `#include <iostream>
using namespace std;

int main() {
    int n;
    while (cin >> n) {
        int mn = 100, mx = -100;
        bool ok = true;
        for (int i = 0; i < n; ++i) {
            int x; cin >> x;
            if (x < 10 || x > 30) ok = false;
            mn = min(mn, x); mx = max(mx, x);
        }
        cout << (ok && mx - mn <= 3 ? "Is SBT" : "Is not SBT") << "\\n";
    }
    return 0;
}`,
  },
  'eoj1040-c': {
    code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n; cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
        a[i] -= 1LL * i * (i + 1) / 2;
    }
    sort(a.begin(), a.end());
    long long mid = a[n / 2], ans = 0;
    for (long long x : a) ans += llabs(x - mid);
    cout << ans << "\\n";
    return 0;
}`,
  },
  'eoj1040-d': {
    code: `#include <iostream>
#include <string>
using namespace std;

bool same(string a, string b) {
    if (a == b) return true;
    if (a.size() % 2) return false;
    int h = a.size() / 2;
    string a1 = a.substr(0, h), a2 = a.substr(h);
    string b1 = b.substr(0, h), b2 = b.substr(h);
    return (same(a1, b1) && same(a2, b2)) ||
           (same(a1, b2) && same(a2, b1));
}

int main() { string a, b; cin >> a >> b; cout << (same(a, b) ? "Yes" : "No") << "\\n"; }`,
  },
  'eoj1040-e': {
    code: `#include <iostream>
#include <vector>
#include <algorithm>
#include <string>
using namespace std;

int main() {
    int n; cin >> n;
    vector<string> a(n);
    for (auto& s : a) cin >> s;
    sort(a.begin(), a.end(), [](const string& x, const string& y) {
        return x + y > y + x;
    });
    for (auto& s : a) cout << s;
    cout << "\\n";
}`,
  },
  'eoj1040-f': {
    code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int T; cin >> T;
    for (int tc = 0; tc < T; ++tc) {
        string a; cin >> a;
        int target = a.size();
        while ((int)a.size() < target) {
            int x = (a[a.size() - 2] - '0') + (a[a.size() - 3] - '0');
            int last = a.back() - '0';
            a.push_back(char('0' + (x * last) % 10));
        }
        int sum = 0;
        for (char c : a) sum += c - '0';
        cout << "case #" << tc << ":\\n" << sum << "\\n";
    }
}`,
  },
  'eoj1040-j': {
    code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s, t; cin >> s >> t;
    if (s > t) swap(s, t);
    for (int i = (int)s.size() - 1; i >= 0; --i) {
        if (s[i] == 'Z') continue;
        string r = s;
        r[i]++;
        for (int j = i + 1; j < (int)r.size(); ++j) r[j] = 'A';
        if (r > s && r < t) { cout << r << "\\n"; return 0; }
    }
    return 0;
}`,
  },
  'eoj1040-k': {
    code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    while (cin >> n) {
        vector<int> c(n + 1), cnt(n + 1, 0);
        vector<long long> ans(n + 1, 0);
        for (int i = 1; i <= n; ++i) cin >> c[i];
        for (int l = 1; l <= n; ++l) {
            fill(cnt.begin(), cnt.end(), 0);
            int best = 0, bestColor = 0;
            for (int r = l; r <= n; ++r) {
                int x = c[r];
                ++cnt[x];
                if (cnt[x] > best || (cnt[x] == best && x < bestColor)) {
                    best = cnt[x]; bestColor = x;
                }
                ++ans[bestColor];
            }
        }
        for (int i = 1; i <= n; ++i) cout << ans[i] << (i == n ? "\\n" : " ");
    }
}`,
  },
};
