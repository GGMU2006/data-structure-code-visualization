#include <iostream>
#include <cstring>
using namespace std;
// @panel dp kind=matrix label=dp 表 rows=n+1 cols=m+1
char s1[512];
char s2[512];
int dp[55][55];

int main() {
    cin >> s1 >> s2;
    int n = strlen(s1);
    int m = strlen(s2);
    if (n > 50 || m > 50) {
        cout << "string length must be <= 50" << endl;
        return 0;
    }
    // @note 状态定义：dp[i][j] 表示把 s1 前 i 个字符改成 s2 前 j 个字符的最少操作次数
    for (int i = 0; i <= n; i++) {
        // @note 边界（第 0 列）：i 个字符全删掉变成空串，需要 i 次删除
        dp[i][0] = i;
    }
    for (int j = 0; j <= m; j++) {
        // @note 边界（第 0 行）：从空串插入 j 个字符，需要 j 次插入
        dp[0][j] = j;
    }
    // @note 填表顺序：i 从上到下、j 从左到右，每格依赖左上、上、左三格
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            // @kind compare
            // @focus dp[i][j], s1[i-1], s2[j-1]
            // @note 末尾字符相同，这一位不用任何操作，直接继承左上方
            if (s1[i - 1] == s2[j - 1]) {
                // @kind write
                // @focus dp[i][j], dp[i-1][j-1]
                dp[i][j] = dp[i - 1][j - 1];
            } else {
                // @note 末尾不同：三种操作分别对应左上（改）、上（删）、左（插）
                int best = dp[i - 1][j - 1];
                if (dp[i - 1][j] < best) {
                    best = dp[i - 1][j];
                }
                if (dp[i][j - 1] < best) {
                    best = dp[i][j - 1];
                }
                // @kind write
                // @focus dp[i][j], dp[i-1][j-1], dp[i-1][j], dp[i][j-1]
                // @note 转移方程：dp[i][j] = min(左上, 上, 左) + 1
                dp[i][j] = best + 1;
            }
        }
    }
    // @kind answer
    // @note 答案位置：dp[n][m]，即把整个 s1 变成整个 s2 的最少操作数
    cout << dp[n][m] << endl;
    return 0;
}
