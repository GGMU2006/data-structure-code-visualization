#include <iostream>
using namespace std;

// @panel A kind=matrix label=三对角矩阵A trim=1
// @panel sa kind=array label=压缩数组sa count=total
int A[6][6];
int sa[40];
int total = 0;

int main() {
    int n;
    cin >> n;
    // @note 读入整个矩阵；带外位置应当都是 0，压缩时会被丢掉
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            // @focus A[i][j]
            cin >> A[i][j];
        }
    }
    // @note 只有主对角线及上下两条对角线（|i-j| <= 1）可能非零
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            if (i - j <= 1 && j - i <= 1) {
                total = total + 1;
                // @kind write
                // @focus sa[total-1]
                sa[total - 1] = A[i][j];
            }
        }
    }
    // @note 三对角矩阵压缩后共 3n-2 个元素
    cout << "packed: ";
    for (int t = 0; t < total; t++) {
        cout << sa[t] << " ";
    }
    cout << endl;
    int r = n - 2;
    int c = n - 3;
    // @note 行优先存放时，一维下标 k = 2*i + j（i、j 从 0 开始）
    int k = 2 * r + c;
    // @kind answer
    // @focus sa[k]
    cout << "A[" << r << "][" << c << "] = sa[" << k << "] = " << sa[k] << endl;
    return 0;
}
