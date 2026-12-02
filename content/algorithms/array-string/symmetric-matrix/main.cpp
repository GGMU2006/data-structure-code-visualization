#include <iostream>
using namespace std;

// @panel A kind=matrix label=对称矩阵A trim=1
// @panel sa kind=array label=压缩数组sa count=total
int A[6][6];
int sa[40];
int total = 0;

int main() {
    int n;
    cin >> n;
    // @note 读入 n 阶矩阵；对称矩阵满足 A[i][j] == A[j][i]
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            // @focus A[i][j]
            cin >> A[i][j];
        }
    }
    // @note 只存下三角（含主对角线），第 i 行之前已经有 i 行元素
    for (int i = 0; i < n; i++) {
        for (int j = 0; j <= i; j++) {
            total = total + 1;
            // @kind write
            // @focus sa[total-1]
            sa[total - 1] = A[i][j];
        }
    }
    // @note 压缩后一共 n(n+1)/2 个元素
    cout << "packed: ";
    for (int t = 0; t < total; t++) {
        cout << sa[t] << " ";
    }
    cout << endl;
    int r = 1;
    int c = n - 1;
    // @note 上三角元素 A[r][c] 与 A[c][r] 同值，把下标换成 (c, r) 再算
    int k = c * (c + 1) / 2 + r;
    // @kind answer
    // @focus sa[k]
    cout << "A[" << r << "][" << c << "] = sa[" << k << "] = " << sa[k] << endl;
    return 0;
}
