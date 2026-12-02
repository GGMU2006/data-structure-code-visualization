#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 rows=m+1 cols=n+1
long long dp[25][25];

int main() {
    int m, n;
    cin >> m >> n;
    if (m < 1 || n < 1 || m > 20 || n > 20) {
        cout << "m, n must be 1..20 (64-bit-safe teaching range)" << endl;
        return 0;
    }
    // @note 状态定义：dp[i][j] 表示从左上角走到第 i 行第 j 列的不同路径条数
    for (int j = 1; j <= n; j++) {
        // @note 边界（第一行）：只能一直往右走，每条路都只有 1 条
        // @focus dp[1][j]
        dp[1][j] = 1;
    }
    for (int i = 1; i <= m; i++) {
        // @note 边界（第一列）：只能一直往下走，也只有 1 条
        // @focus dp[i][1]
        dp[i][1] = 1;
    }
    // @note 填表顺序：i 从上到下、j 从左到右，保证上方与左方的格子先算好
    for (int i = 2; i <= m; i++) {
        for (int j = 2; j <= n; j++) {
            // @kind write
            // @focus dp[i][j], dp[i-1][j], dp[i][j-1]
            // @note 转移方程：dp[i][j] = dp[i-1][j] + dp[i][j-1]，最后一步从上面或左边进来
            dp[i][j] = dp[i - 1][j] + dp[i][j - 1];
        }
    }
    // @kind answer
    // @note 答案位置：dp[m][n]，走到右下角的路径总数
    cout << dp[m][n] << endl;
    return 0;
}
