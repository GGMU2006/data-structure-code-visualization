#include <iostream>
#include <cstring>
using namespace std;
// @panel s kind=array label=字符串 s count=n
char s[16];
int last[26];
int n;

int main() {
    cin >> s;
    n = strlen(s);
    // @note last[c] 记录字符 c 上一次出现的位置，先全部置为 -1
    for (int i = 0; i < 26; i++) {
        last[i] = -1;
    }
    int l = 0;
    int best = 0;
    int bestL = 0;
    int bestR = 0;
    // @note 右指针 r 逐个扩展窗口；遇到重复字符时，左指针 l 跳到上次出现位置之后
    for (int r = 0; r < n; r++) {
        int c = s[r] - 'a';
        // @kind compare
        // @focus l, r, s[r]
        if (last[c] >= l) {
            // @kind select
            // @focus l, s[l]
            // @note s[r] 上次出现在窗口内：把左边界收紧到上次位置 + 1，保证窗口无重复
            l = last[c] + 1;
        }
        last[c] = r;
        if (r - l + 1 > best) {
            // @kind answer
            // @focus s[l], s[r]
            // @note 当前窗口 [l, r] 更长，刷新最优长度与最优区间
            best = r - l + 1;
            bestL = l;
            bestR = r;
        }
    }
    // @note 输出最长无重复子串的长度
    cout << best << endl;
    // @note 再输出这个子串本身
    for (int i = bestL; i <= bestR; i++) {
        cout << s[i];
    }
    cout << endl;
    return 0;
}
