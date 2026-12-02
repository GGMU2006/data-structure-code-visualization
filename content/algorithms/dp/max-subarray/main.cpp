#include <iostream>
using namespace std;
// @panel a kind=array label=数组 a count=n
// @panel dp kind=array label=dp 表 count=n
int a[105];
int dp[105];

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个整数，允许出现负数
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }
    // @note 状态定义：dp[i] 表示“以 a[i] 结尾”的连续子数组的最大和
    dp[0] = a[0];
    int best = dp[0];
    // @note 填表顺序：i 从左到右，每一格只依赖左边一格
    for (int i = 1; i < n; i++) {
        // @note 转移：前面的和为正就接上去，否则从 a[i] 重新开一段
        if (dp[i - 1] + a[i] > a[i]) {
            // @kind write
            // @focus dp[i], dp[i-1], a[i]
            dp[i] = dp[i - 1] + a[i];
        } else {
            // @kind write
            // @focus dp[i], a[i]
            // @note 之前的累计和反而是拖累，果断丢弃，从当前元素重新开始
            dp[i] = a[i];
        }
        // @kind compare
        // @focus dp[i], best
        // @note 每填一格就和全局最大值 best 比较一次
        if (dp[i] > best) {
            // @kind answer
            // @focus best, dp[i]
            best = dp[i];
        }
    }
    // @note 答案位置：不是 dp[n-1]，而是所有 dp[i] 的最大值 best
    cout << best << endl;
    return 0;
}
