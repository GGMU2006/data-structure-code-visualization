#include <iostream>
using namespace std;
// @panel pile kind=array label=每堆香蕉数 bars=1 count=n
int pile[20];
int n;

int main() {
    int h;
    cin >> n >> h;
    int maxP = 0;
    // @note 读入每堆香蕉数，同时记录最大堆，作为二分上界
    for (int i = 0; i < n; i++) {
        cin >> pile[i];
        if (pile[i] > maxP) {
            maxP = pile[i];
        }
    }
    int lo = 1;
    int hi = maxP;
    int ans = maxP;
    // @note 二分答案：速度 k 越大总耗时越少，判定“k 小时能吃完”具有单调性
    while (lo <= hi) {
        // @focus lo, hi
        int mid = (lo + hi) / 2;
        int hours = 0;
        // @note 用速度 mid 计算吃完所有香蕉需要的小时数（每堆向上取整）
        for (int i = 0; i < n; i++) {
            // @kind compare
            // @focus pile[i], mid, hours
            hours = hours + (pile[i] + mid - 1) / mid;
        }
        if (hours <= h) {
            ans = mid;
            hi = mid - 1;
            // @kind answer
            // @focus mid, hours
            // @note 时间够用：mid 可行，记录下来并尝试更小的速度
        } else {
            // @note 时间不够：速度必须更大，收缩左边界
            lo = mid + 1;
        }
    }
    // @note 输出满足 h 小时内的最小速度
    cout << ans << endl;
    return 0;
}
