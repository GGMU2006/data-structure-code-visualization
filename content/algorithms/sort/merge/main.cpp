#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
// @panel tmp kind=array label=辅助数组 tmp count=n
int A[105];
int tmp[105];

// @note 归并排序的分治函数：先让 [left, mid] 与 [mid+1, right] 各自有序，再把它们合并
void mergeSort(int left, int right) {
    if (left >= right) {
        return;
    }
    int mid = (left + right) / 2;
    mergeSort(left, mid);
    mergeSort(mid + 1, right);
    int i = left;
    int j = mid + 1;
    int k = left;
    // @kind compare
    // @focus A[i], A[j]
    // @note 双指针比较两段的首元素，较小的先写进辅助数组 tmp
    while (i <= mid && j <= right) {
        if (A[i] <= A[j]) {
            // @kind write
            // @focus tmp[k], A[i]
            tmp[k] = A[i];
            i++;
        } else {
            // @kind write
            // @focus tmp[k], A[j]
            tmp[k] = A[j];
            j++;
        }
        k++;
    }
    // @note 左段还有剩余，整段搬到 tmp 末尾
    while (i <= mid) {
        tmp[k] = A[i];
        i++;
        k++;
    }
    // @note 右段还有剩余，整段搬到 tmp 末尾
    while (j <= right) {
        tmp[k] = A[j];
        j++;
        k++;
    }
    // @kind write
    // @note 把 tmp 中已经有序的 [left, right] 复制回 A，供上一层继续合并
    for (int t = left; t <= right; t++) {
        // @focus A[t], tmp[t]
        A[t] = tmp[t];
    }
}

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个待排序的整数
    for (int i = 0; i < n; i++) {
        cin >> A[i];
    }
    // @note 从整个区间 [0, n-1] 开始递归：一直二分到单元素，再逐层两两归并
    mergeSort(0, n - 1);
    // @kind answer
    // @note 每层归并都保证局部有序，最顶层合并完就整体有序
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
