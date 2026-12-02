#include <iostream>

using namespace std;

#define INF 999

// @panel G kind=graphMatrix label=带权有向图 directed=1 weighted=1 visited=done
int G[6][6];
// @panel dist kind=array label=最短距离 dist count=n
int dist[6];
// @panel path kind=array label=前驱 path count=n
int path[6];
int done[6];
int n;

int main() {
    int m;
    cin >> n >> m;
    for (int k = 0; k < m; k++) {
        int u, v, w;
        cin >> u >> v >> w;
        // @kind write
        // @focus G[u][v]
        // @note 有向图只写 u 到 v 一个方向
        G[u][v] = w;
    }
    // @note 初始化：源点 0 的距离是 0，其余顶点先当作无穷远
    for (int i = 0; i < n; i++) {
        // @focus dist[i], path[i]
        dist[i] = INF;
        path[i] = -1;
    }
    dist[0] = 0;
    // @note 一共 n 轮：每轮从未确定的顶点里挑 dist 最小的一个定稿
    for (int t = 0; t < n; t++) {
        int k = -1;
        for (int i = 0; i < n; i++) {
            // @kind compare
            // @focus dist[i], done[i], k
            if (done[i] == 0 && (k == -1 || dist[i] < dist[k])) {
                k = i;
            }
        }
        // @kind select
        // @focus k, dist[k]
        // @note 顶点 k 的 dist 已经不可能再变小，标记 done 视为定稿
        done[k] = 1;
        for (int j = 0; j < n; j++) {
            // @note 以 k 为中转松弛：dist[k] + w(k,j) 更短就改写 dist[j]
            if (G[k][j] != 0 && dist[k] + G[k][j] < dist[j]) {
                dist[j] = dist[k] + G[k][j];
                path[j] = k;
            }
        }
    }
    // @note 输出源点 0 到每个顶点的最短距离
    for (int i = 0; i < n; i++) {
        cout << dist[i] << " ";
    }
    cout << "\n";
    return 0;
}
