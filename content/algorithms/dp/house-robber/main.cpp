#include <iostream>
using namespace std;
// @panel a kind=houses label=街道 count=n compareLine=32 writeLine=35
// @panel dp kind=array label=dp 表 count=len
int a[105];
int dp[105];

int main() {
    int n;
    cin >> n;
    if (n < 0 || n > 100) {
        cout << "n must be 0..100" << endl;
        return 0;
    }
    int len = n + 1;
    // @note 读入 n 间房的金额，房屋下标从 0 开始
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }
    // @note 状态定义：dp[i] 表示只考虑前 i 间房（a[0] 到 a[i-1]）能偷到的最高金额
    dp[0] = 0;
    // @note 边界：只考虑 1 间房时，直接偷它
    // @focus dp[1], a[0]
    dp[1] = a[0];
    // @note 填表顺序：i 从 2 到 n 从左到右，每格只依赖前两格
    for (int i = 2; i <= n; i++) {
        // @note 先假设不偷第 i 间房，继承前 i-1 间的最优解
        dp[i] = dp[i - 1];
        // @kind compare
        // @focus dp[i], dp[i-2], a[i-1]
        // @note 转移方程：dp[i] = max(dp[i-1], dp[i-2] + a[i-1])，偷了它就不能偷第 i-1 间
        if (dp[i - 2] + a[i - 1] > dp[i]) {
            // @kind write
            // @focus dp[i]
            dp[i] = dp[i - 2] + a[i - 1];
        }
    }
    // @kind answer
    // @note 答案位置：dp[n]，即考虑完全部 n 间房的最高金额
    cout << dp[n] << endl;
    return 0;
}
