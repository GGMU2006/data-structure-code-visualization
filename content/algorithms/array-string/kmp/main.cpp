#include <iostream>
#include <cstring>
using namespace std;

// @panel S kind=array label=主串S count=n
// @panel T kind=array label=模式串T count=m
// @panel nxt kind=array label=next数组nxt count=m
char S[20];
char T[20];
int nxt[20];

int main() {
    cin >> S;
    cin >> T;
    int n = (int)strlen(S);
    int m = (int)strlen(T);
    // @note nxt[0] = -1：0 号位置失配时，主串指针后移一格、模式串从头开始
    nxt[0] = -1;
    int j = 0;
    int k = -1;
    // @note 递推求 nxt：nxt[j] 表示前 j 个字符的最长相等前后缀长度
    while (j < m - 1) {
        // @kind compare
        // @focus T[j], T[k]
        if (k == -1 || T[j] == T[k]) {
            j = j + 1;
            k = k + 1;
            // @kind write
            // @focus nxt[j]
            nxt[j] = k;
        } else {
            // @note 失配就沿着已有的 nxt 往回退，直到能继续匹配
            k = nxt[k];
        }
    }
    cout << "next: ";
    for (int t = 0; t < m; t++) {
        cout << nxt[t] << " ";
    }
    cout << endl;
    // @note 正式匹配：主串指针 i 从不回退，失配只让 j 跳到 nxt[j]
    int i = 0;
    j = 0;
    while (i < n && j < m) {
        // @kind compare
        // @focus S[i], T[j]
        if (j == -1 || S[i] == T[j]) {
            i = i + 1;
            j = j + 1;
        } else {
            j = nxt[j];
        }
    }
    // @kind answer
    if (j == m) {
        cout << "match at " << (i - m) << endl;
    } else {
        cout << "not found" << endl;
    }
    return 0;
}
