#include <iostream>
using namespace std;
// @panel candy kind=array label=每人糖果数 bars=1 count=n
int rating[20];
int candy[20];
int n;

int main() {
    cin >> n;
    // @note 读入 n 个孩子的评分，初始化每人 1 颗糖
    for (int i = 0; i < n; i++) {
        cin >> rating[i];
        candy[i] = 1;
    }
    // @note 第一遍从左往右：右边评分更高就比左边多 1 颗
    for (int i = 1; i < n; i++) {
        // @kind compare
        // @focus rating[i-1], rating[i], candy[i]
        if (rating[i] > rating[i - 1]) {
            // @kind write
            // @note 右孩子评分更高，candy[i] = candy[i-1] + 1
            candy[i] = candy[i - 1] + 1;
        }
    }
    // @note 第二遍从右往左：左边评分更高且糖果不够时补到右边 + 1
    for (int i = n - 2; i >= 0; i--) {
        // @kind compare
        // @focus rating[i], rating[i+1], candy[i]
        if (rating[i] > rating[i + 1] && candy[i] <= candy[i + 1]) {
            // @kind write
            // @note 左孩子评分更高，补到 candy[i] = candy[i+1] + 1
            candy[i] = candy[i + 1] + 1;
        }
    }
    int total = 0;
    for (int i = 0; i < n; i++) {
        // @focus candy[i]
        total = total + candy[i];
    }
    // @note 两遍扫描后 candy[i] 同时满足左右规则，求和即最少糖果数
    cout << total << endl;
    for (int i = 0; i < n; i++) {
        cout << candy[i] << " ";
    }
    cout << endl;
    return 0;
}
