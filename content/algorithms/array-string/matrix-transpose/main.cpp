#include <iostream>
using namespace std;
// @panel A kind=matrix label=原矩阵 A rows=n cols=m
// @panel B kind=matrix label=转置矩阵 B rows=m cols=n
int A[8][8], B[8][8];

int main() {
    // @note 输入 n 行 m 列的原矩阵
    int n, m;
    cin >> n >> m;
    if (n < 1 || n > 8 || m < 1 || m > 8) {
        cout << "n 和 m 必须在 1..8 之间" << endl;
        return 0;
    }
    // @note 先按行优先读入原矩阵 A
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) cin >> A[i][j];
    }
    // @note 转置矩阵 B 开辟为 m 行 n 列，每个位置只被写一次
    // @note 转置：把 A[i][j] 写到 B[j][i]，行列下标互换
    // @focus A, B
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) {
            // @kind write
            // @focus B[j][i], A[i][j]
            B[j][i] = A[i][j];
        }
    }
    // @note 转置后是 m 行 n 列，按新矩阵逐行输出
    // @focus B
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) cout << B[i][j] << " ";
        cout << endl;
    }
    return 0;
}
