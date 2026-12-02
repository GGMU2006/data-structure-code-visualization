#include <iostream>
using namespace std;
// @panel dp kind=array label=凑出 j 元的最少张数 count=m
// @panel coin kind=array label=面值（已降序） bars=1 count=n
int coin[10];
int cnt[10];
int dp[16];
int n;
int amount;
int m;

int main() {
    cin >> n >> amount;
    // @note 读入 n 种纸币面值与目标金额
    for (int i = 0; i < n; i++) {
        cin >> coin[i];
    }
    m = amount + 1;
    // @note 贪心第一步：按面值从大到小排序（排序键就是纸币面值）
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            // @kind compare
            // @focus coin[j], coin[j+1]
            if (coin[j] < coin[j + 1]) {
                int t = coin[j];
                // @kind swap
                // @note 小面值后移，让大面值排在前面
                coin[j] = coin[j + 1];
                coin[j + 1] = t;
            }
        }
    }
    int rem = amount;
    int greedy = 0;
    // @note 贪心第二步：每次尽量用当前最大面值，能换几张换几张
    for (int i = 0; i < n; i++) {
        // @focus coin[i], rem
        // @kind select
        // @note 用 cnt[i] 张面值 coin[i]，余数交给更小的面值
        cnt[i] = rem / coin[i];
        greedy = greedy + cnt[i];
        rem = rem % coin[i];
    }
    // @note 再算动态规划最优值：dp[j] 表示凑出 j 元的最少张数
    dp[0] = 0;
    for (int j = 1; j <= amount; j++) {
        dp[j] = 999;
    }
    for (int j = 1; j <= amount; j++) {
        for (int i = 0; i < n; i++) {
            // @kind compare
            // @focus dp[j], dp[j-coin[i]]
            if (coin[i] <= j && dp[j - coin[i]] + 1 < dp[j]) {
                // @kind write
                // @note 用一张 coin[i] 更优：dp[j] = dp[j-coin[i]] + 1
                dp[j] = dp[j - coin[i]] + 1;
            }
        }
    }
    // @note 输出贪心张数与最优张数；两者不同就说明贪心失效
    cout << greedy << " " << dp[amount] << endl;
    return 0;
}
