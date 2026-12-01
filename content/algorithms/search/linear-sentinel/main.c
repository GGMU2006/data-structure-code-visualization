#include <stdio.h>

// @panel A kind=array label=顺序表（0号为哨兵） count=total
int A[12];
// @note 哨兵：把待查关键字放进 A[0]，循环一定能停下来
int total;

int main() {
    int n;
    scanf("%d", &n);
    total = n + 1;
    for (int i = 1; i <= n; i++) {
        // @focus A[i], i
        scanf("%d", &A[i]);
    }
    int key;
    scanf("%d", &key);
    // @note 把 key 存进 A[0] 当哨兵，循环里就不用再判断下标越界
    A[0] = key;
    int i = n;
    int cmp = 0;
    // @note 从表尾往前逐个比较，直到碰上等于 key 的位置
    while (A[i] != key) {
        // @kind compare
        // @focus A[i], i
        cmp++;
        i--;
    }
    cmp++;
    // @note i 停在 0，说明只和哨兵相等：整个表里都没有 key
    if (i == 0) {
        // @kind prune
        printf("pos = 0\n");
    } else {
        // @kind answer
        printf("pos = %d\n", i);
    }
    printf("cmp = %d\n", cmp);
    return 0;
}
