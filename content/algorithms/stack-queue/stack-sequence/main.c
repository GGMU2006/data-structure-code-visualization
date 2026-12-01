#include <stdio.h>

#define MAXSIZE 8

// @panel st kind=stackQueue label=顺序栈 st top=top orientation=vertical
int st[MAXSIZE];

int main() {
    int n;
    scanf("%d", &n);
    int top = -1;
    // @note 栈顶指针 top 指向当前栈顶元素，空栈时 top = -1
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        top = top + 1;
        // @kind write
        // @focus top, st[top]
        // @note 入栈：top 先加一，再把 x 写入 st[top]
        st[top] = x;
    }
    // @note 出栈只能从栈顶取，后进先出，所以输出顺序与输入相反
    while (top >= 0) {
        // @kind visit
        // @focus st[top], top
        printf("%d ", st[top]);
        top = top - 1;
    }
    // @note 入栈出栈都只动一个指针，时间是 O(1)；出栈结束后 top 又回到 -1
    // @focus st, top
    printf("\n");
    return 0;
}
