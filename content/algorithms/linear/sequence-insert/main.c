#include <stdio.h>

#define MAXSIZE 12

// @panel A kind=array label=顺序表 L count=n
int A[MAXSIZE];

int main() {
    int n;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf("%d", &A[i]);
    }
    int pos, x;
    // @note 插入位置 pos 是 1 基，对应下标 pos-1；合法范围是 1..n+1
    scanf("%d %d", &pos, &x);
    // @note 从表尾开始逐个后移一位，给新元素腾出空位
    for (int i = n - 1; i >= pos - 1; i--) {
        // @kind write
        // @focus A[i+1], A[i]
        A[i + 1] = A[i];
    }
    // @kind write
    // @focus A[pos-1], x
    // @note 空位出现后写入 x，再把表长加一
    A[pos - 1] = x;
    n = n + 1;
    // @note 输出插入后的顺序表；插入平均移动 n/2 个元素，时间 O(n)
    for (int i = 0; i < n; i++) {
        // @kind visit
        // @focus A[i], i
        printf("%d ", A[i]);
    }
    printf("\n");
    return 0;
}
