#include <vector>
#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 rows=n+1 cols=cap+1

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
    vector<int> w(n + 1, 0);
    vector<int> v(n + 1, 0);
    // @note 读入每件物品的重量与价值到 vector
    for (int i = 1; i <= n; i++) {
        cin >> w[i] >> v[i];
        if (w[i] < 0) {
            cout << "w[i] must be >= 0" << endl;
            return 0;
        }
    }
    vector<vector<int>> dp(n + 1, vector<int>(cap + 1, 0));
    for (int i = 1; i <= n; i++) {
        // @note 第 i 件物品逐容量比较放与不放
        // @focus dp[i][j]
        for (int j = 0; j <= cap; j++) {
            // @note 先继承不放入第 i 件物品的最优值
            dp[i][j] = dp[i - 1][j];
            // @kind compare
            // @focus dp[i][j], dp[i-1][j-w[i]]
            if (j >= w[i] && dp[i - 1][j - w[i]] + v[i] > dp[i][j]) {
                // @note 放入更优时更新 vector dp
                // @kind write
                // @focus dp[i][j]
                dp[i][j] = dp[i - 1][j - w[i]] + v[i];
            }
        }
    }
    // @note 答案在 vector dp[n][cap]
    // @focus dp[n][cap]
    cout << dp[n][cap] << endl;
    return 0;
}
