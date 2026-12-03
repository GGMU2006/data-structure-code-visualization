#include <iostream>
using namespace std;
// @panel A kind=array label=原数组 A bars=1 count=n
// @panel C kind=array label=计数数组 C bars=1 count=mx+1
// @panel B kind=array label=输出数组 B bars=1 count=n
int A[64], B[64], C[64];

int main() {
    int n;
    cin >> n;
    if (n < 0 || n > 64) {
        cout << "n 必须在 0..64 之间" << endl;
        return 0;
    }
    int mx = 0;
    for (int i = 0; i < n; i++) {
        cin >> A[i];
        if (A[i] < 0 || A[i] > 63) {
            cout << "A[i] 必须在 0..63 之间" << endl;
            return 0;
        }
        if (A[i] > mx) mx = A[i];
    }
    // @note 计数排序不比较元素，先把每个值出现的次数统计到 C 数组
    for (int i = 0; i <= mx; i++) C[i] = 0;
    // @focus A, C
    for (int i = 0; i < n; i++) C[A[i]]++;
    // @note 对 C 做前缀和：C[v] 变成“小于等于 v 的元素个数”
    // @focus C
    for (int v = 1; v <= mx; v++) C[v] += C[v - 1];
    // @note 从右往左稳定放置：相同值的相对次序不变
    // @focus B, C
    for (int i = n - 1; i >= 0; i--) {
        // @kind write
        // @focus B, C[A[i]], A[i]
        B[C[A[i]] - 1] = A[i];
        C[A[i]]--;
    }
    // @note 按 B 的顺序输出，得到升序序列
    for (int i = 0; i < n; i++) cout << B[i] << " ";
    return 0;
}
