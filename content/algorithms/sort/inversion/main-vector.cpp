#include <vector>
#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
// @panel ans kind=vars names=ans
int ans = 0;

void mergeSort(vector<int>& A, vector<int>& tmp, int left, int right) {
    if (left >= right) return;
    // @note 先把区间二分，左右两段分别排好序
    int mid = (left + right) / 2;
    mergeSort(A, tmp, left, mid);
    mergeSort(A, tmp, mid + 1, right);
    int i = left;
    int j = mid + 1;
    int k = left;
    // @note 合并两个有序段，右段先出时一次累加逆序对
    // @focus A[i], A[j]
    while (i <= mid && j <= right) {
        if (A[i] <= A[j]) {
            tmp[k] = A[i];
            i++;
        } else {
            // @note 右段当前元素小于左段剩余全部元素
            // @kind write
            // @focus ans, A[i], A[j]
            tmp[k] = A[j];
            j++;
            ans += mid - i + 1;
        }
        k++;
    }
    // @note 搬运剩余段到 vector tmp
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
    // @note 写回 vector A，继续向上合并
    for (int p = left; p <= right; p++) A[p] = tmp[p];
}

int main() {
    int n;
    cin >> n;
    if (n < 0 || n > 64) {
        cout << "n 必须在 0..64 之间" << endl;
        return 0;
    }
    vector<int> A(n), tmp(n);
    for (int i = 0; i < n; i++) cin >> A[i];
    mergeSort(A, tmp, 0, n - 1);
    // @kind answer
    // @focus ans
    cout << ans;
    return 0;
}
