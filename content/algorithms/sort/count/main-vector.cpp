#include <vector>
#include <iostream>
using namespace std;
// @panel A kind=array label=原数组 A bars=1 count=n
// @panel C kind=array label=计数数组 C bars=1 count=mx+1
// @panel B kind=array label=输出数组 B bars=1 count=n

int main() {
    int n;
    cin >> n;
    if (n < 0 || n > 64) {
        cout << "n 必须在 0..64 之间" << endl;
        return 0;
    }
    vector<int> A;
    A.resize(n);
    int mx = 0;
    for (int i = 0; i < n; i++) {
        cin >> A[i];
        if (A[i] < 0 || A[i] > 63) {
            cout << "A[i] 必须在 0..63 之间" << endl;
            return 0;
        }
        if (A[i] > mx) mx = A[i];
    }
    vector<int> C(mx + 1, 0);
    vector<int> B(n, 0);
    // @note 统计每个值出现次数到 vector C
    // @focus A, C
    for (int i = 0; i < n; i++) C[A[i]]++;
    // @note 对 vector C 做前缀和，得到每个值的末尾位置
    // @focus C
    for (int v = 1; v <= mx; v++) C[v] += C[v - 1];
    // @note 从右往左写回 vector B，保证稳定
    // @focus B, C
    for (int i = n - 1; i >= 0; i--) {
        // @kind write
        B[C[A[i]] - 1] = A[i];
        C[A[i]]--;
    }
    // @note 输出 vector B 的升序结果
    for (int i = 0; i < n; i++) cout << B[i] << " ";
    return 0;
}
