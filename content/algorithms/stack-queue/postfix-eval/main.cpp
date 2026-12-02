#include <iostream>
#include <cstdlib>
using namespace std;

#define MAXSIZE 8

// @panel st kind=stackQueue label=操作数栈 st top=top orientation=vertical
char tok[16];
int st[MAXSIZE];

int main() {
    int k;
    cin >> k;
    int top = -1;
    for (int i = 0; i < k; i++) {
        cin >> tok;
        bool isOp = false;
        if (tok[1] == '\0' && (tok[0] == '+' || tok[0] == '-' || tok[0] == '*' || tok[0] == '/')) {
            isOp = true;
        }
        if (isOp) {
            // @note 遇到运算符：先弹出的 b 是右操作数，后弹出的 a 才是左操作数
            int b = st[top];
            top = top - 1;
            int a = st[top];
            top = top - 1;
            int r = 0;
            if (tok[0] == '+') r = a + b;
            else if (tok[0] == '-') r = a - b;
            else if (tok[0] == '*') r = a * b;
            else r = a / b;
            top = top + 1;
            // @kind write
            // @focus st[top], a, b
            // @note 把 a op b 的结果压回栈顶，继续参与后面的运算
            st[top] = r;
        } else {
            top = top + 1;
            // @kind write
            // @focus st[top], i
            // @note 操作数直接入栈，等后面的运算符来取
            st[top] = atoi(tok);
        }
    }
    // @note 扫描完毕栈里只剩一个数，它就是整个后缀表达式的值
    // @kind answer
    // @focus st[top]
    cout << st[top] << endl;
    return 0;
}
