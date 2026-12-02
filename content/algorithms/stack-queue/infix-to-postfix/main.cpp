#include <iostream>
#include <cstring>
using namespace std;

#define MAXSIZE 16

// @panel op kind=stackQueue label=运算符栈 op top=top orientation=vertical
// @panel post kind=array label=后缀序列 post count=k
char op[MAXSIZE];
char post[64];

int prec(char c) {
    if (c == '+' || c == '-') return 1;
    if (c == '*' || c == '/') return 2;
    return 0;
}

int main() {
    // @note 读入中缀表达式：操作数是单个小写字母，不含空格
    char s[64];
    cin >> s;
    int len = strlen(s);
    int top = -1;
    int k = 0;
    // @note 先把运算栈的空位填成空格，便于观察栈里当前有哪些运算符
    memset(op, ' ', MAXSIZE);
    for (int i = 0; i < len; i++) {
        char ch = s[i];
        if (ch >= 'a' && ch <= 'z') {
            // @kind write
            // @focus post[k], k
            // @note 操作数直接进入后缀序列，不经过栈
            post[k] = ch;
            k = k + 1;
        } else if (ch == '(') {
            // @note 左括号先入栈，充当优先级的最低屏障
            top = top + 1;
            op[top] = ch;
        } else if (ch == ')') {
            // @note 右括号：一直弹出运算符直到遇见左括号
            while (top >= 0 && op[top] != '(') {
                // @kind write
                // @focus op[top], post[k]
                post[k] = op[top];
                k = k + 1;
                top = top - 1;
            }
            // @note 左括号只用来定界，本身不进入后缀序列
            top = top - 1;
        } else {
            // @kind compare
            // @focus op[top], s[i], top
            // @note 栈顶运算符优先级不低于当前运算符时，先弹出栈顶
            while (top >= 0 && op[top] != '(' && prec(op[top]) >= prec(ch)) {
                post[k] = op[top];
                k = k + 1;
                top = top - 1;
            }
            // @note 弹出的都是更该先算的运算符，处理完再把当前运算符压栈
            top = top + 1;
            op[top] = ch;
        }
    }
    // @note 扫描结束后，把栈里剩下的运算符依次弹出到后缀序列
    while (top >= 0) {
        post[k] = op[top];
        k = k + 1;
        top = top - 1;
    }
    post[k] = '\0';
    // @kind answer
    // @focus post, k
    cout << post << endl;
    return 0;
}
