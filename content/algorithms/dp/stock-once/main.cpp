#include <iostream>
using namespace std;
// @panel prices kind=array label=股价 prices count=n
// @panel dp kind=array label=dp 表 count=n
int prices[105];
int dp[105];

int main() {
    int n;
    cin >> n;
    // @note 读入 n 天的股价
    for (int i = 0; i < n; i++) {
        cin >> prices[i];
    }
    // @note 状态定义：dp[i] 表示前 i+1 天里只做一次“先买后卖”能获得的最大利润
    dp[0] = 0;
    int minPrice = prices[0];
    // @note 填表顺序：i 从左到右，一边扫一边维护历史最低价 minPrice
    for (int i = 1; i < n; i++) {
        // @note 今天价格刷新历史最低价，它就是“今天买入”的最低成本
        if (prices[i] < minPrice) {
            minPrice = prices[i];
        }
        // @note 先继承前一天的答案（今天不操作）
        // @focus dp[i], dp[i-1]
        dp[i] = dp[i - 1];
        // @kind compare
        // @focus prices[i], minPrice, dp[i]
        // @note 转移方程：dp[i] = max(dp[i-1], prices[i] - minPrice)
        if (prices[i] - minPrice > dp[i]) {
            // @kind write
            // @focus dp[i], minPrice
            // @note 今天卖出更划算，更新答案
            dp[i] = prices[i] - minPrice;
        }
    }
    // @kind answer
    // @note 答案位置：dp[n-1]；全部下跌时答案为 0（可以选择不交易）
    cout << dp[n - 1] << endl;
    return 0;
}
