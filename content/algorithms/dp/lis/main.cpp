#include <iostream>
using namespace std;
// @panel a kind=array label=数组 a count=n
// @panel dp kind=array label=dp 表 count=n
int a[105];
int dp[105];

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个整数
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }
    // @note 状态定义：dp[i] 表示以 a[i] 结尾的最长递增子序列长度（子序列不要求连续）
    dp[0] = 1;
    int ans = 1;
    // @note 填表顺序：i 从左到右，每算一格都要回顾它前面的所有位置
    for (int i = 1; i < n; i++) {
        // @note 最差情况：自己单独成一个长度为 1 的序列
        dp[i] = 1;
        for (int j = 0; j < i; j++) {
            // @kind compare
            // @focus a[j], a[i], dp[j]
            // @note 只有 a[j] < a[i] 才能把 a[i] 接在以 a[j] 结尾的序列后面
            if (a[j] < a[i] && dp[j] + 1 > dp[i]) {
                // @kind write
                // @focus dp[i], dp[j], a[i]
                // @note 转移方程：dp[i] = max(dp[i], dp[j] + 1)，对所有 j < i 取最优
                dp[i] = dp[j] + 1;
            }
        }
        // @kind compare
        // @focus dp[i], ans
        // @note 答案取所有 dp[i] 的最大值，因为最长递增子序列不一定在末尾结束
        if (dp[i] > ans) {
            // @kind answer
            // @focus ans
            ans = dp[i];
        }
    }
    // @note 答案位置：ans = max(dp[0..n-1])
    cout << ans << endl;
    return 0;
}
