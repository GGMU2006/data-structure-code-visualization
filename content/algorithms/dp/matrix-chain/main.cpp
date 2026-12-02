#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 trim=1
// @panel p kind=array label=维度p count=n+1
int p[25];
int dp[25][25];

int main() {
    int n;
    cin >> n;
    // @note 维度数组 p[0..n] 共 n+1 个数：第 i 个矩阵的规模是 p[i-1] × p[i]，所以相邻矩阵一定能相乘
    for (int i = 0; i <= n; i++) {
        cin >> p[i];
    }
    // @note 状态定义：dp[l][r] 表示把第 l 个到第 r 个矩阵乘成一个矩阵所需的最少标量乘法次数
    for (int len = 2; len <= n; len++) {
        // @note 填表顺序：区间长度 len 从 2 到 n 递增，保证所有更短的子链都已经算好
        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
            // @note 枚举分割点 k：先把 A[l..k] 乘成一个，再把 A[k+1..r] 乘成一个，最后两个结果相乘
            for (int k = l; k < r; k++) {
                // @focus dp[l][k], dp[k+1][r], dp[l][r]
                // @note 合并代价 = 左半代价 + 右半代价 + 最后那次相乘的 p[l] × p[k+1] × p[r+1]
                int cost = dp[l][k] + dp[k + 1][r] + p[l] * p[k + 1] * p[r + 1];
                // @kind compare
                // @focus dp[l][r], cost
                // @note 第一个分割点无条件采用，之后只在代价更小时更新
                if (k == l || cost < dp[l][r]) {
                    // @kind write
                    // @focus dp[l][r]
                    dp[l][r] = cost;
                }
            }
        }
    }
    // @kind answer
    // @focus dp[0][n-1]
    // @note 答案位置：dp[0][n-1]，把 n 个矩阵连乘成一个所需的最少标量乘法次数
    cout << dp[0][n - 1] << endl;
    return 0;
}
