#include <iostream>
#include <cstring>
using namespace std;

// @panel S kind=array label=主串S count=n
// @panel T kind=array label=模式串T count=m
// @panel pos kind=array label=匹配位置pos count=pcnt
char S[20];
char T[20];
int pos[20];
int pcnt = 0;

int main() {
    cin >> S;
    cin >> T;
    int n = (int)strlen(S);
    int m = (int)strlen(T);
    // @note 从主串的每个位置 i 出发，逐字符与模式串比较
    for (int i = 0; i + m <= n; i++) {
        int j = 0;
        // @kind compare
        // @focus S[i], T[j]
        while (j < m && S[i + j] == T[j]) {
            j = j + 1;
        }
        // @note j 走到 m 说明这一段完全匹配，记下起点 i
        // @focus i, j
        if (j == m) {
            pcnt = pcnt + 1;
            // @kind answer
            // @focus pos[pcnt-1]
            pos[pcnt - 1] = i;
        }
        // @note 本轮不匹配时 i 只后移一位，已比较过的字符下一轮还要重比
    }
    // @note 扫描结束后 pos 里存的就是全部匹配起点，没有匹配则输出 not found
    if (pcnt == 0) {
        cout << "not found" << endl;
    } else {
        cout << "matches: ";
        for (int t = 0; t < pcnt; t++) {
            cout << pos[t] << " ";
        }
        cout << endl;
    }
    return 0;
}
