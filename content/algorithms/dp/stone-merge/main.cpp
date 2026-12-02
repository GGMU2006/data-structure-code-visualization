#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 trim=1
int dp[105][105];
int sum[105];

int main() {
    int n;
    cin >> n;
    // @note sum[i] 是前 i 堆石子的前缀和，用它 O(1) 求出任意区间 [i, j] 的石子总重量
    for (int i = 1; i <= n; i++) {
        int x;
        cin >> x;
        sum[i] = sum[i - 1] + x;
    }
    // @note 状态定义：dp[i][j] 表示把第 i 堆到第 j 堆合并成一堆的最小代价；i == j 时代价为 0
    for (int len = 2; len <= n; len++) {
        // @note 填表顺序：先按区间长度 len 从小到大，再枚举左端点 i，保证更短的子区间已经算好
        for (int i = 1; i + len - 1 <= n; i++) {
            int j = i + len - 1;
            // @note 枚举分界点 k：先把 [i, k] 与 [k+1, j] 各自合并，再把这两堆合成一堆
            for (int k = i; k < j; k++) {
                // @focus dp[i][k], dp[k+1][j], dp[i][j]
                // @note 合并代价 = 左段代价 + 右段代价 + 本区间的石子总重量
                int cost = dp[i][k] + dp[k + 1][j] + sum[j] - sum[i - 1];
                // @kind compare
                // @focus dp[i][j], cost
                // @note 第一个分界点直接采用，之后只保留更小的代价
                if (k == i || cost < dp[i][j]) {
                    // @kind write
                    // @focus dp[i][j]
                    dp[i][j] = cost;
                }
            }
        }
    }
    // @kind answer
    // @note 答案位置：dp[1][n]，把所有石子合并成一堆的最小总代价
    cout << dp[1][n] << endl;
    return 0;
}
