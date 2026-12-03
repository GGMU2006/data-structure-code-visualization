#include <vector>
#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 rows=n+1 cols=m+1
char s1[1024];
char s2[1024];

int main() {
    cin >> s1 >> s2;
    int n = 0;
    int m = 0;
    while (s1[n] != 0) n++;
    while (s2[m] != 0) m++;
    if (n > 50 || m > 50) {
        cout << "string length must be <= 50" << endl;
        return 0;
    }
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    // @note dp[i][j] 表示 s1 前 i 个字符与 s2 前 j 个字符的 LCS 长度
    for (int i = 1; i <= n; i++) {
        // @note 按行从上到下、列从左到右填 vector 表
        for (int j = 1; j <= m; j++) {
            // @kind compare
            // @focus dp[i][j], s1[i-1], s2[j-1]
            if (s1[i - 1] == s2[j - 1]) {
                // @note 末尾字符相同，长度加一
                // @kind write
                // @focus dp[i][j], dp[i-1][j-1]
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                // @note 末尾不同，取上方或左方较大值
                // @kind write
                // @focus dp[i][j], dp[i-1][j], dp[i][j-1]
                if (dp[i - 1][j] > dp[i][j - 1]) dp[i][j] = dp[i - 1][j];
                else dp[i][j] = dp[i][j - 1];
            }
        }
    }
    // @kind answer
    // @note 答案在 vector dp[n][m]
    // @focus dp[n][m]
    cout << dp[n][m] << endl;
    return 0;
}
