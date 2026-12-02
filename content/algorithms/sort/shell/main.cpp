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
    // @note 增量 gap 从 n/2 开始逐轮折半，直到 gap=1 做最后一次完整插入排序
    for (int gap = n / 2; gap > 0; gap = gap / 2) {
        // @note 当前增量 gap：下标相差 gap 的元素属于同一组，组内做直接插入排序
        for (int i = gap; i < n; i++) {
            int key = A[i];
            int j = i - gap;
            // @kind compare
            // @focus A[j], key, A[i]
            // @note 只在同组内往前比较，跨组元素互不影响
            while (j >= 0 && A[j] > key) {
                // @kind write
                // @focus A[j], A[j+gap]
                // @note 同组前一个元素更大，后移 gap 位
                A[j + gap] = A[j];
                j = j - gap;
            }
            // @kind write
            // @focus A[j+gap], key
            // @note key 落到本组的正确位置
            A[j + gap] = key;
        }
    }
    // @kind answer
    // @note gap 缩到 1 时序列已“基本有序”，最后一轮移动很少，整体性能优于直接插入
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
