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
    // @note 读入每件物品的重量 w[i] 与价值 v[i]
    for (int i = 1; i <= n; i++) {
        cin >> w[i] >> v[i];
        if (w[i] < 0) {
            cout << "w[i] must be >= 0" << endl;
            return 0;
        }
    }
    for (int i = 1; i <= n; i++) {
        // @note 第 i 件物品：对每个容积 j 比较“不放”和“放”两种方案
        // @focus dp[i][j]
        for (int j = 0; j <= cap; j++) {
            // @note 先继承不放第 i 件物品时的最优值
            dp[i][j] = dp[i - 1][j];
            // @kind compare
            // @focus dp[i][j], dp[i-1][j]
            if (j >= w[i] && dp[i - 1][j - w[i]] + v[i] > dp[i][j]) {
                // @kind write
                // @note 放第 i 件物品更优：dp[i][j] = dp[i-1][j-w[i]] + v[i]
                dp[i][j] = dp[i - 1][j - w[i]] + v[i];
            }
        }
    }
    // @note 答案在 dp[n][cap]：前 n 件物品、容量 cap 的最大价值
    // @focus dp[n][cap]
    cout << dp[n][cap] << endl;
    return 0;
}
