#include <iostream>
using namespace std;
// @panel a kind=array label=每格跳跃力 bars=1 count=n
int a[20];
int n;

int main() {
    cin >> n;
    // @note 读入 n 个格子的跳跃力
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }
    int farthest = 0;
    bool ok = true;
    // @note 贪心：farthest 是当前能跳到的最远下标，逐格扫描并更新它
    for (int i = 0; i < n; i++) {
        // @kind compare
        // @focus i, farthest
        if (i > farthest) {
            ok = false;
            // @kind prune
            // @note 第 i 格已经超出可达范围，后面的格子全部不可达
            break;
        }
        if (i + a[i] > farthest) {
            // @focus a[i], farthest
            // @kind write
            // @note 从第 i 格起跳能到 i + a[i]，刷新最远可达距离
            farthest = i + a[i];
        }
        // @focus i, a[i]
        if (farthest >= n - 1) {
            // @note 已经能到达终点，提前结束扫描
            break;
        }
    }
    if (farthest < n - 1) {
        ok = false;
    }
    // @note 输出能否到达终点（1 能 / 0 不能）与最终最远距离
    cout << ok << " " << farthest << endl;
    return 0;
}
