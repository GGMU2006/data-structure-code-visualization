#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 rows=n+1 cols=cap+1
int dp[12][205];
int w[105];
int v[105];

int main() {
    int n, cap;
    cin >> n >> cap;
    if (n < 0 || n > 10) {
        cout << "n must be 0..10" << endl;
        return 0;
    }
    if (cap < 0 || cap > 200) {
        cout << "cap must be 0..200" << endl;
        return 0;
    }
    // @note 读入每种物品的重量 w[i] 与价值 v[i]，物品下标从 1 开始
    for (int i = 1; i <= n; i++) {
        cin >> w[i] >> v[i];
    }
    for (int i = 1; i <= n; i++) {
        // @note 状态定义：dp[i][j] 表示前 i 种物品、容量为 j 时能获得的最大价值
        for (int j = 0; j <= cap; j++) {
            // @note 先继承“一件第 i 种物品都不拿”的方案
            // @focus dp[i][j], dp[i-1][j]
            dp[i][j] = dp[i - 1][j];
            // @kind compare
            // @focus dp[i][j], dp[i][j-w[i]], v[i]
            // @note 完全背包的关键：再拿一件时从“同一行”的 j-w[i] 转移，允许继续拿同一种
            if (j >= w[i] && dp[i][j - w[i]] + v[i] > dp[i][j]) {
                // @kind write
                // @focus dp[i][j], dp[i][j-w[i]]
                // @note 转移方程：dp[i][j] = max(dp[i-1][j], dp[i][j-w[i]] + v[i])
                dp[i][j] = dp[i][j - w[i]] + v[i];
            }
        }
    }
    // @kind answer
    // @note 答案位置：dp[n][cap]；填表顺序是 i 从小到大、j 从小到大
    cout << dp[n][cap] << endl;
    return 0;
}
