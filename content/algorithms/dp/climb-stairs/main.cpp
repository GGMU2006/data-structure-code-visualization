#include <iostream>
using namespace std;
// @panel dp kind=stairs label=爬楼梯 count=len
int dp[105];

int main() {
    int n;
    cin >> n;
    if (n < 0 || n > 45) {
        cout << "n must be 0..45 (int-safe teaching range)" << endl;
        return 0;
    }
    int len = n + 1;
    // @note 状态定义：dp[i] 表示爬到第 i 阶台阶一共有多少种走法
    // @focus dp[0]
    dp[0] = 1;
    // @note 边界：0 阶算 1 种“原地不动”的方案；到第 1 阶只能跨 1 步，也是 1 种
    // @focus dp[1]
    dp[1] = 1;
    // @note 填表顺序：i 从小到大，每一格只依赖它前面两格
    for (int i = 2; i <= n; i++) {
        // @kind write
        // @focus dp[i], dp[i-1], dp[i-2]
        // @note 转移方程：dp[i] = dp[i-1] + dp[i-2]，最后一步要么跨 1 阶，要么跨 2 阶
        dp[i] = dp[i - 1] + dp[i - 2];
    }
    // @kind answer
    // @note 答案位置：dp[n]，即爬到第 n 阶的方案总数
    cout << dp[n] << endl;
    return 0;
}
