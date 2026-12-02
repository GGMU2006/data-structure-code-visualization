#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
int A[105];

// @note 一次划分：取 A[low] 当基准，划分完基准会落到它的最终位置
int partition(int low, int high) {
    // @note 挖坑法：基准值先存进 pivot，low 位置就空出一个“坑”
    int pivot = A[low];
    // @note 两个指针向中间夹：右边找比基准小的填左坑，左边找比基准大的填右坑
    while (low < high) {
        // @kind compare
        // @focus A[high], pivot
        while (low < high && A[high] >= pivot) {
            high--;
        }
        // @kind write
        // @focus A[low], A[high]
        // @note 把右边这个小于基准的元素填进左坑，high 处变成新坑
        A[low] = A[high];
        // @kind compare
        // @focus A[low], pivot
        while (low < high && A[low] <= pivot) {
            low++;
        }
        // @kind write
        // @focus A[high], A[low]
        // @note 把左边这个大于基准的元素填进右坑，low 处变成新坑
        A[high] = A[low];
    }
    // @kind write
    // @focus A[low], pivot
    // @note 最后剩下的坑留给基准，它的左边都不大于它、右边都不小于它
    A[low] = pivot;
    return low;
}

void quickSort(int low, int high) {
    // @note 区间长度小于 2 时天然有序，递归返回
    if (low >= high) {
        return;
    }
    int mid = partition(low, high);
    // @note 基准归位后，左右两个子区间互不影响，分别递归即可
    quickSort(low, mid - 1);
    quickSort(mid + 1, high);
}

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个待排序的整数
    for (int i = 0; i < n; i++) {
        cin >> A[i];
    }
    quickSort(0, n - 1);
    // @kind answer
    // @note 分治结束后整个数组有序
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
