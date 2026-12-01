#include <stdio.h>

// @panel A kind=matrix label=稀疏矩阵A
// @panel T kind=matrix label=三元组表T（行/列/值） trim=1
int A[6][6];
int T[20][3];

int main() {
    int m, n, t;
    scanf("%d %d %d", &m, &n, &t);
    // @note 只读入 t 个非零元素：行号、列号、值
    for (int k = 0; k < t; k++) {
        int r, c, v;
        scanf("%d %d %d", &r, &c, &v);
        // @kind write
        // @focus T[k][0], T[k][1], T[k][2]
        T[k][0] = r;
        T[k][1] = c;
        T[k][2] = v;
        // @note 同时把非零元填回矩阵，方便与三元组表对照
        // @focus A[r][c]
        A[r][c] = v;
    }
    // @note 三元组表每行是（行号，列号，值），表中没出现的元素都隐含为 0
    // @focus t
    printf("triplets:\n");
    // @note 逐行打印非零元，输出行数正好等于 t，零元素不占任何空间
    for (int k = 0; k < t; k++) {
        printf("%d %d %d\n", T[k][0], T[k][1], T[k][2]);
    }
    return 0;
}
