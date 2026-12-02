#include <iostream>
using namespace std;

// @panel A kind=matrix label=下三角矩阵A trim=1
// @panel sa kind=array label=压缩数组sa count=total
int A[6][6];
int sa[40];
int total = 0;

int main() {
    int n;
    cin >> n;
    // @note 读入整个矩阵；真正有信息的是下三角，上三角应当全等于同一个常量
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            // @focus A[i][j]
            cin >> A[i][j];
        }
    }
    // @note 上三角元素全部等于同一个常量，真正需要区分的是下三角
    for (int i = 0; i < n; i++) {
        for (int j = 0; j <= i; j++) {
            total = total + 1;
            // @kind write
            // @focus sa[total-1]
            sa[total - 1] = A[i][j];
        }
    }
    // @note 末尾补一个位置存上三角的常量，共 n(n+1)/2 + 1 个元素
    total = total + 1;
    // @kind write
    // @focus sa[total-1]
    sa[total - 1] = A[0][n - 1];
    cout << "packed: ";
    for (int t = 0; t < total; t++) {
        cout << sa[t] << " ";
    }
    cout << endl;
    // @note 取上三角元素时直接读常量槽
    int k = n * (n + 1) / 2;
    // @kind answer
    // @focus sa[k]
    cout << "A[0][" << (n - 1) << "] = sa[" << k << "] = " << sa[k] << endl;
    return 0;
}
