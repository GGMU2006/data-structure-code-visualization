#include <iostream>
#include <cstring>
using namespace std;
// @panel dp kind=matrix label=dp 表 rows=n+1 cols=m+1
char s1[1024];
char s2[1024];
int dp[55][55];

int main() {
    cin >> s1 >> s2;
    int n = strlen(s1);
    int m = strlen(s2);
    if (n > 50 || m > 50) {
        cout << "string length must be <= 50" << endl;
        return 0;
    }
    // @note 状态定义：dp[i][j] 表示 s1 前 i 个字符与 s2 前 j 个字符的最长公共子序列长度；第 0 行第 0 列为 0
    for (int i = 1; i <= n; i++) {
        // @note 填表顺序：i 从上到下、j 从左到右，保证左、上、左上三格都已算好
        for (int j = 1; j <= m; j++) {
            // @kind compare
            // @focus dp[i][j], s1[i-1], s2[j-1]
            // @note 末尾字符相同，这个字符一定可以进入答案，长度等于去掉它的两个前缀加 1
            if (s1[i - 1] == s2[j - 1]) {
                // @kind write
                // @focus dp[i][j], dp[i-1][j-1]
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                // @note 末尾字符不同，至少有一个字符用不上，在“去掉 s1 末尾”与“去掉 s2 末尾”中取较大者
                if (dp[i - 1][j] > dp[i][j - 1]) {
                    // @kind write
                    // @focus dp[i][j], dp[i-1][j]
                    dp[i][j] = dp[i - 1][j];
                } else {
                    // @kind write
                    // @focus dp[i][j], dp[i][j-1]
                    dp[i][j] = dp[i][j - 1];
                }
            }
        }
    }
    // @kind answer
    // @note 答案位置：dp[n][m]，填表顺序是按行从上到下、每行从左到右
    cout << dp[n][m] << endl;
    return 0;
}
