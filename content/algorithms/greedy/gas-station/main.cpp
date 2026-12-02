#include <iostream>
using namespace std;
// @panel gas kind=array label=每站汽油量 bars=1 count=n
int gas[20];
int cost[20];
int n;

int main() {
    cin >> n;
    // @note 读入 n 个加油站的汽油量 gas[i]
    for (int i = 0; i < n; i++) {
        cin >> gas[i];
    }
    // @note 读入从第 i 站到第 i+1 站要消耗的油量 cost[i]
    for (int i = 0; i < n; i++) {
        cin >> cost[i];
    }
    int total = 0;
    int tank = 0;
    int start = 0;
    // @note 贪心：total 判断整体是否有解，tank 记录从当前起点出发的剩余油量
    for (int i = 0; i < n; i++) {
        // @focus gas[i], cost[i]
        int diff = gas[i] - cost[i];
        total = total + diff;
        tank = tank + diff;
        // @kind compare
        // @focus tank, total, gas[i]
        if (tank < 0) {
            // @focus start, tank
            // @kind prune
            // @note 从 start 到 i 的累计油量为负，前面任何起点都撑不到这里，起点改为 i+1
            start = i + 1;
            tank = 0;
        }
    }
    // @note 总油量小于总消耗时无解，否则 start 就是唯一可行的起点
    if (total < 0) {
        cout << -1 << endl;
    } else {
        cout << start << endl;
    }
    return 0;
}
