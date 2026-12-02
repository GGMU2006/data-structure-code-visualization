#include <iostream>

using namespace std;

// @panel adj kind=matrix rows=n cols=m label=可匹配边矩阵
int adj[6][6];
// @panel matchL kind=array count=n label=左部匹配 matchL
int matchL[6];
// @panel matchR kind=array count=m label=右部匹配 matchR
int matchR[6];
bool vis[6];
int n;
int m;

int dfs(int u) {
    // @note 给左点 u 找右点：按编号从小到大扫描它的邻接矩阵行
    for (int v = 0; v < m; v++) {
        // @kind compare
        // @focus adj[u][v], vis[v]
        if (adj[u][v] == 1 && !vis[v]) {
            vis[v] = true;
            // @note 本轮已经试过 v，同一次增广里不再重复访问，避免绕圈
            if (matchR[v] == -1) {
                // @kind select
                // @focus matchR[v], matchL[u]
                // @note 右点 v 还空着，直接把 u 和 v 配成一对
                matchR[v] = u;
                matchL[u] = v;
                return 1;
            }
            // @note v 被 matchR[v] 占着：递归让它的旧搭档另找一个右点
            if (dfs(matchR[v]) == 1) {
                // @kind write
                // @focus matchR[v], matchL[u]
                // @note 旧搭档让位成功，u 接手 v，匹配数不变但完成一次“换人”
                matchR[v] = u;
                matchL[u] = v;
                return 1;
            }
        }
    }
    // @note u 的边全试完仍然失败，返回 0，让上一层换别的右点继续
    return 0;
}

int main() {
    int e;
    cin >> n >> m >> e;
    for (int k = 0; k < e; k++) {
        int u, v;
        cin >> u >> v;
        // @kind write
        // @focus adj[u][v]
        // @note 左点 u 与右点 v 之间有一条可匹配边
        adj[u][v] = 1;
    }
    for (int i = 0; i < n; i++) {
        matchL[i] = -1;
    }
    for (int j = 0; j < m; j++) {
        matchR[j] = -1;
    }
    int cnt = 0;
    // @note 依次为每个左点尝试增广；每成功一次，最大匹配数就加 1
    for (int u = 0; u < n; u++) {
        for (int j = 0; j < m; j++) {
            vis[j] = false;
        }
        // @kind select
        // @focus u, matchL[u]
        // @note 每次尝试前清空 vis：同一条增广链上每个右点只访问一次
        if (dfs(u) == 1) {
            cnt++;
        }
    }
    // @kind answer
    // @focus cnt
    // @note 输出最大匹配数，再按左点编号列出每一对匹配
    cout << "match = " << cnt << "\n";
    for (int i = 0; i < n; i++) {
        // @focus matchL[i], i
        if (matchL[i] != -1) {
            cout << "L" << i << " - R" << matchL[i] << "\n";
        }
    }
    return 0;
}
