#include <iostream>
using namespace std;

// @panel A kind=matrix label=二维数组A（行优先） trim=1
int A[6][6];

int main() {
    int m, n, base, size, i, j;
    cin >> m >> n >> base >> size >> i >> j;
    // @note 先把行列信息填进矩阵，直观看到 m 行 n 列的行优先排布
    for (int r = 0; r < m; r++) {
        for (int c = 0; c < n; c++) {
            // @kind write
            // @focus A[r][c]
            A[r][c] = r * 10 + c;
        }
    }
    // @note 行优先：目标元素前面有 i 整行（共 i*n 个），再加本行前 j 个
    int k = i * n + j;
    // @focus A[i][j]
    // @kind select
    // @note 每个元素占 size 个字节，地址 = 基址 + k * size
    int loc = base + k * size;
    // @kind answer
    // @focus k, loc
    // @note 线性下标与最终字节地址都由行列号直接算出，不用真的去找元素
    cout << "k = " << i << " * " << n << " + " << j << " = " << k << endl;
    cout << "LOC(A[" << i << "][" << j << "]) = " << base << " + " << k << " * " << size << " = " << loc << endl;
    return 0;
}
