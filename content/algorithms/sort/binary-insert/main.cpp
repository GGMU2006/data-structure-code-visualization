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
    // @note 前 i 个元素已经有序，用折半查找给 A[i] 找插入位置，比较次数从 O(i) 降到 O(log i)
    for (int i = 1; i < n; i++) {
        int key = A[i];
        int low = 0;
        int high = i - 1;
        // @note 不断折半：low 停在第一个大于 key 的位置，high 停在最后一个不大于 key 的位置
        while (low <= high) {
            int mid = (low + high) / 2;
            // @kind compare
            // @focus A[mid], key, low, high
            // @note 中间元素比 key 大，答案在左半区；否则在右半区
            if (A[mid] > key) {
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }
        // @note 找到落点 low 后，把 A[low..i-1] 整体后移一位（元素移动次数和直接插入相同）
        for (int j = i - 1; j >= low; j--) {
            // @kind write
            // @focus A[j], A[j+1]
            A[j + 1] = A[j];
        }
        // @kind write
        // @focus A[low], key
        // @note 把 key 写入 low，前 i+1 个元素仍然有序
        A[low] = key;
    }
    // @kind answer
    // @note 输出最终有序序列
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
