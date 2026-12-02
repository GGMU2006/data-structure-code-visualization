#include <iostream>
using namespace std;

// @panel A kind=array label=有序表 count=n
int A[20];
int n;

int main() {
    int key;
    cin >> n;
    for (int i = 0; i < n; i++) {
        // @focus A[i], i
        cin >> A[i];
    }
    cin >> key;
    int low = 0;
    int high = n - 1;
    int mid = -1;
    int cmp = 0;
    // @note low 与 high 夹住待查区间，每轮取中点把区间折半
    while (low <= high) {
        mid = (low + high) / 2;
        cmp++;
        // @kind compare
        // @focus A[mid], low, high, mid
        if (A[mid] == key) {
            // @note 命中：A[mid] 就是待查关键字
            break;
        } else if (A[mid] < key) {
            // @note A[mid] 偏小，答案只可能在右半边
            low = mid + 1;
        } else {
            // @note A[mid] 偏大，答案只可能在左半边
            high = mid - 1;
        }
    }
    // @note 循环结束时 mid 只是最后一次的中点，还要再确认一次是否命中
    if (mid >= 0 && A[mid] == key) {
        // @kind answer
        // @focus A[mid]
        cout << "index = " << mid << endl;
    } else {
        // @kind prune
        cout << "index = -1" << endl;
    }
    cout << "cmp = " << cmp << endl;
    return 0;
}
