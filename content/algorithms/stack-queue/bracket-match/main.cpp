#include <iostream>
#include <cstring>
using namespace std;

#define MAXSIZE 8

// @panel st kind=stackQueue label=括号栈 st top=top orientation=vertical
// @panel s kind=array label=待检查串 s count=len
char st[MAXSIZE];
char s[64];

int main() {
    // @note 读入待检查的括号串，例如 ([{}])
    cin >> s;
    int len = strlen(s);
    int top = -1;
    bool ok = true;
    // @note 先把栈里的空位都填成空格，方便观察哪些格子已经被占用
    memset(st, ' ', MAXSIZE);
    for (int i = 0; i < len; i++) {
        char ch = s[i];
        if (ch == '(' || ch == '[' || ch == '{') {
            top = top + 1;
            // @kind write
            // @focus top, st[top], s[i]
            // @note 左括号一律入栈：top 加一后把字符写入栈顶
            st[top] = ch;
        } else {
            // @kind compare
            // @focus st[top], s[i], top
            if (top < 0) {
                // @note 栈空却来了右括号，说明右括号多余，匹配失败
                ok = false;
                break;
            }
            if ((ch == ')' && st[top] == '(') || (ch == ']' && st[top] == '[') || (ch == '}' && st[top] == '{')) {
                // @note 与栈顶左括号配对成功，弹出栈顶
                top = top - 1;
            } else {
                // @note 与栈顶左括号类型不同，匹配失败
                ok = false;
                break;
            }
        }
    }
    // @note 扫描结束后栈必须为空，否则说明还有左括号没被匹配
    if (ok && top != -1) {
        ok = false;
    }
    if (ok) {
        // @kind answer
        // @focus len, top
        cout << "YES" << endl;
    } else {
        // @kind answer
        cout << "NO" << endl;
    }
    return 0;
}
