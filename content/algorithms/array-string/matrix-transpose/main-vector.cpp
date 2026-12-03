#include <vector>
#include <iostream>
using namespace std;
// @panel A kind=matrix label=原矩阵 A rows=n cols=m
// @panel B kind=matrix label=转置矩阵 B rows=m cols=n

int main() {
    // @note 输入 n 行 m 列，并检查 1..8 的规模
    int n, m;
    cin >> n >> m;
    if (n < 1 || n > 8 || m < 1 || m > 8) {
        cout << "n 和 m 必须在 1..8 之间" << endl;
        return 0;
    }
    vector<vector<int>> A(n, vector<int>(m, 0));
    vector<vector<int>> B(m, vector<int>(n, 0));
    // @note 按行优先读入 vector<vector<int>> A
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) cin >> A[i][j];
    }
    // @note 转置：A[i][j] 写到 B[j][i]，行列互换
    // @focus A, B
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) {
            // @kind write
            // @focus B[j][i], A[i][j]
            B[j][i] = A[i][j];
        }
    }
    // @note B 是 m 行 n 列，逐行输出
    // @focus B
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) cout << B[i][j] << " ";
        cout << endl;
    }
    return 0;
}
