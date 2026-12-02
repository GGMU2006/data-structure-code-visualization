#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
// @panel cnt kind=array label=各桶计数 cnt count=10
int A[105];
int bucket[10][105];
int cnt[10];

int main() {
    int n;
    cin >> n;
    int maxv = 0;
    // @note 读入数据，同时记录最大值以决定要按几位分配
    for (int i = 0; i < n; i++) {
        cin >> A[i];
        if (A[i] > maxv) {
            maxv = A[i];
        }
    }
    // @note 从个位开始，每一轮按“当前位”上的数字把元素分进 0~9 号桶
    for (int exp = 1; maxv / exp > 0; exp = exp * 10) {
        // @note 先清空 10 个桶的计数器，cnt[d] 记录第 d 个桶里已有几个元素
        for (int d = 0; d < 10; d++) {
            cnt[d] = 0;
        }
        for (int i = 0; i < n; i++) {
            int digit = (A[i] / exp) % 10;
            // @kind write
            // @focus A[i]
            // @note 取出 A[i] 当前位的数字 digit，把它追加到第 digit 个桶的末尾
            bucket[digit][cnt[digit]] = A[i];
            cnt[digit]++;
        }
        int k = 0;
        // @note 按 0~9 号桶的顺序把元素收回数组：桶内先入先出，所以按位排序是稳定的
        for (int d = 0; d < 10; d++) {
            for (int t = 0; t < cnt[d]; t++) {
                // @kind write
                // @focus A[k]
                // @note 把第 d 个桶的元素依次写回 A，本轮结束后数组按低若干位有序
                A[k] = bucket[d][t];
                k++;
            }
        }
    }
    // @kind answer
    // @note 最高位也分配完，数组整体有序
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
