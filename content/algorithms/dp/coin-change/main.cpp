#include <iostream>
using namespace std;
// @panel coins kind=array label=硬币 coins count=n
// @panel dp kind=array label=dp 表 count=len
int coins[105];
int dp[105];

int main() {
    int n, amount;
    cin >> n >> amount;
    int len = amount + 1;
    // @note 读入 n 种硬币的面值
    for (int i = 0; i < n; i++) {
        cin >> coins[i];
    }
    // @note 状态定义：dp[j] 表示凑出金额 j 需要的最少硬币枚数，INF 表示凑不出来
    int INF = 9999;
    // @note 边界：凑出金额 0 需要 0 枚硬币
    // @focus dp[0]
    dp[0] = 0;
    // @note 其余金额先置为 INF，后面才能用“更小”来更新
    for (int j = 1; j <= amount; j++) {
        dp[j] = INF;
    }
    // @note 填表顺序：外层枚举硬币种类，内层金额从小到大（完全背包的一维写法）
    for (int i = 0; i < n; i++) {
        for (int j = coins[i]; j <= amount; j++) {
            // @kind compare
            // @focus dp[j], dp[j-coins[i]], coins[i]
            // @note 转移方程：dp[j] = min(dp[j], dp[j-coins[i]] + 1)，即再用一枚当前硬币
            if (dp[j - coins[i]] + 1 < dp[j]) {
                // @kind write
                // @focus dp[j], dp[j-coins[i]]
                dp[j] = dp[j - coins[i]] + 1;
            }
        }
    }
    // @kind answer
    // @note 答案位置：dp[amount]；若仍为 INF 说明这些面值凑不出该金额，输出 -1
    if (dp[amount] == INF) {
        cout << -1 << endl;
    } else {
        cout << dp[amount] << endl;
    }
    return 0;
}
