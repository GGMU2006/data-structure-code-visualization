#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
int A[105];

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个待排序的整数
    for (int i = 0; i < n; i++) {
        cin >> A[i];
    }
    // @note 第 i 轮从未排序区 A[i..n-1] 里挑出最小值，放到 A[i]
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++) {
            // @kind compare
            // @focus A[j], A[min]
            // @note 发现更小的元素，记下它的下标，min 始终指向当前最小值
            if (A[j] < A[min]) {
                min = j;
            }
        }
        // @note min 就是本轮最小值的位置；只有它不在 i 时才需要交换
        if (min != i) {
            int temp = A[i];
            // @kind swap
            // @focus A[i], A[min]
            // @note 一次交换把最小值送到已排序区的末尾，已排序区扩大一位
            A[i] = A[min];
            A[min] = temp;
        }
    }
    // @kind answer
    // @note n-1 轮后只剩最后一个元素，它必然最大，直接输出
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
