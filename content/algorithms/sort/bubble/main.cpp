#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
int A[105];

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个待排序整数
    for (int i = 0; i < n; i++) {
        cin >> A[i];
    }
    // @note 共做 n-1 趟冒泡，每一趟把未排序区的最小值“冒”到最前面
    // @focus i
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false;
        for (int j = n - 1; j > i; j--) {
            // @kind compare
            // @focus A[j-1], A[j]
            if (A[j] < A[j - 1]) {
                int temp = A[j];
                // @kind swap
                // @focus A[j-1], A[j]
                // @note 逆序对：交换相邻元素 A[j-1] 与 A[j]
                A[j] = A[j - 1];
                A[j - 1] = temp;
                swapped = true;
            }
        }
        // @note 本趟没有发生交换，说明已经有序，提前结束
        if (!swapped) {
            break;
        }
    }
    // @note 输出最终的有序序列
    // @focus A[i]
    for (int i = 0; i < n; i++) {
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
