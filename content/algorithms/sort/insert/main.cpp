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
    // @note 把 A[0] 看作长度为 1 的有序区，从 A[1] 开始依次插入
    for (int i = 1; i < n; i++) {
        int key = A[i];
        int j = i - 1;
        // @kind compare
        // @focus A[j], key
        // @note 从有序区末尾往前比较：凡是比 key 大的元素都要后移一位
        while (j >= 0 && A[j] > key) {
            // @kind write
            // @focus A[j], A[j+1]
            // @note A[j] 比 key 大，把它搬到后一个位置，给 key 腾地方
            A[j + 1] = A[j];
            j--;
        }
        // @kind write
        // @focus A[j+1], key
        // @note j+1 就是空出来的位置，把 key 放进去，前 i+1 个元素重新有序
        A[j + 1] = key;
    }
    // @kind answer
    // @note 有序区扩大到整个数组，直接输出
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
