#include <iostream>

using namespace std;

#define INF 999

// @panel G kind=graphMatrix label=带权无向图 directed=0 weighted=1 visited=sel
int G[6][6];
// @panel dist kind=array label=候选边权 dist count=n
int dist[6];
// @panel sel kind=array label=已选顶点 sel count=n
int sel[6];
int from[6];
int n;

int main() {
    int m;
    cin >> n >> m;
    for (int k = 0; k < m; k++) {
        int u, v, w;
        cin >> u >> v >> w;
        // @kind write
        // @focus G[u][v], G[v][u]
        // @note 无向带权图：一条边写对称的两个格子
        G[u][v] = w;
        G[v][u] = w;
    }
    // @note 初始化：dist[i] 先记成 0 号顶点到 i 的边权，没有边则记为无穷
    for (int i = 0; i < n; i++) {
        // @focus dist[i], from[i]
        if (i != 0 && G[0][i] == 0) {
            dist[i] = INF;
            from[i] = -1;
        } else {
            dist[i] = G[0][i];
            from[i] = 0;
        }
    }
    // @note 顶点 0 是生成树的起点，先标记为已选
    sel[0] = 1;
    int total = 0;
    // @note 还要选 n-1 个顶点：每轮挑 dist 最小的未选顶点并入生成树
    for (int t = 1; t < n; t++) {
        int k = -1;
        for (int i = 0; i < n; i++) {
            // @kind compare
            // @focus dist[i], sel[i], k
            if (sel[i] == 0 && (k == -1 || dist[i] < dist[k])) {
                k = i;
            }
        }
        // @kind select
        // @focus k, dist[k], from[k]
        // @note 选出 k：边 (from[k], k) 就是本轮加入生成树的那条边
        sel[k] = 1;
        total = total + dist[k];
        cout << from[k] << " - " << k << " : " << dist[k] << "\n";
        for (int j = 0; j < n; j++) {
            // @note 用 k 的邻边更新候选：更短的边替换 dist[j] 并记下 from[j]
            if (sel[j] == 0 && G[k][j] != 0 && G[k][j] < dist[j]) {
                dist[j] = G[k][j];
                from[j] = k;
            }
        }
    }
    // @note n-1 条边全部选完，total 就是最小生成树的总权值
    cout << "total = " << total << "\n";
    return 0;
}
