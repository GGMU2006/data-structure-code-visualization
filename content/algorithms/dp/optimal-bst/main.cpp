#include <iostream>
using namespace std;
// @panel dp kind=matrix label=dp 表 trim=1
// @panel w kind=matrix label=区间权和 w trim=1
// @panel root kind=matrix label=最优根 root trim=1
int f[25];
int pre[25];
int w[25][25];
int dp[25][25];
int root[25][25];

int main() {
    int n;
    cin >> n;
    // @note 关键字已按 key[0] < key[1] < ... 排好序，f[i] 是第 i 个关键字的查找频率（权值）
    for (int i = 0; i < n; i++) {
        cin >> f[i];
        pre[i + 1] = pre[i] + f[i];
    }
    // @note 状态定义：w[l][r] 是 [l, r] 的权和；dp[l][r] 是由这段关键字构成的一棵 BST 的最小加权查找代价
    for (int len = 1; len <= n; len++) {
        // @note 填表顺序：区间长度 len 从小到大，dp[l][r] 只依赖长度更短的两个子区间
        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
            // @focus w[l][r]
            // @note 区间权和：这一段里每个关键字都要先和这一层的根比较一次，整段权值都会累加进代价
            w[l][r] = pre[r + 1] - pre[l];
            int best = 0;
            int bestk = l;
            // @note 枚举根 k：左子树放 [l, k-1]，右子树放 [k+1, r]，空区间代价为 0
            for (int k = l; k <= r; k++) {
                // @focus dp[l][r], dp[l][k-1], dp[k+1][r]
                int left = 0;
                int right = 0;
                if (k > l) {
                    left = dp[l][k - 1];
                }
                if (k < r) {
                    right = dp[k + 1][r];
                }
                // @note 转移方程：dp[l][r] = w[l][r] + min( dp[l][k-1] + dp[k+1][r] )
                int cost = left + right;
                // @kind compare
                // @focus best, cost
                // @note 第一个根无条件采用，之后只保留左右子树代价更小的根
                if (k == l || cost < best) {
                    best = cost;
                    bestk = k;
                }
            }
            // @kind write
            // @focus dp[l][r], root[l][r], w[l][r]
            // @note 子树最小代价加上本区间权和，才是这一段的期望比较次数；root 记下选中的根
            dp[l][r] = best + w[l][r];
            root[l][r] = bestk;
        }
    }
    // @kind answer
    // @note 答案位置：dp[0][n-1]；root[0][n-1] 记录最优根，顺着 root 查下去就能还原整棵最优 BST
    cout << dp[0][n - 1] << endl;
    return 0;
}
