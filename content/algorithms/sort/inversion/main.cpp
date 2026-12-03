#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
// @panel ans kind=vars names=ans
int A[64], tmp[64];
int ans = 0;

void mergeSort(int left, int right) {
    if (left >= right) return;
    // @note 先把区间二分，左右两段分别排好序后再合并
    int mid = (left + right) / 2;
    mergeSort(left, mid);
    mergeSort(mid + 1, right);
    int i = left;
    int j = mid + 1;
    int k = left;
    // @note 合并两个有序段；右段元素先出时，它小于左段剩余的全部元素
    while (i <= mid && j <= right) {
        // @kind compare
        // @focus A[i], A[j]
        if (A[i] <= A[j]) {
            tmp[k] = A[i];
            i++;
        } else {
            // @note 右段先出，一次性累加左段剩余个数 mid-i+1
            // @kind write
            // @focus ans, A[i], A[j]
            tmp[k] = A[j];
            j++;
            ans += mid - i + 1;
        }
        k++;
    }
    while (i <= mid) {
        tmp[k] = A[i];
        i++;
        k++;
    }
    while (j <= right) {
        tmp[k] = A[j];
        j++;
        k++;
    }
    // @note 把合并结果复制回原数组，继续向上合并
    for (int p = left; p <= right; p++) A[p] = tmp[p];
}

int main() {
    int n;
    cin >> n;
    if (n < 0 || n > 64) {
        cout << "n 必须在 0..64 之间" << endl;
        return 0;
    }
    for (int i = 0; i < n; i++) cin >> A[i];
    mergeSort(0, n - 1);
    // @kind answer
    // @focus ans
    cout << ans;
    return 0;
}
