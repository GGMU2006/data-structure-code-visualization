#include <iostream>

using namespace std;

#define INF 999

typedef struct Edge {
    int u;
    int v;
    int w;
} Edge;

// @panel E kind=graphEdges label=输入边表 u=u v=v w=w
Edge E[7];
// @panel dist kind=matrix label=最短路矩阵(999=无穷) trim=1
int dist[5][5];
int n;

int main() {
    int m;
    cin >> n >> m;
    // @note 初始化：自己到自己距离为 0，其余先记作无穷
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            // @focus dist[i][j], i, j
            if (i == j) {
                dist[i][j] = 0;
            } else {
                dist[i][j] = INF;
            }
        }
    }
    for (int k = 0; k < m; k++) {
        int u, v, w;
        cin >> u >> v >> w;
        E[k].u = u;
        E[k].v = v;
        E[k].w = w;
        // @kind write
        // @focus dist[u][v]
        // @note 有向边 u→v 的权值直接写进矩阵
        dist[u][v] = w;
    }
    // @note 第 k 轮：所有路径都允许借用顶点 k 作为中转站
    for (int k = 0; k < n; k++) {
        // @note 用 k 中转，可能让一些 i 到 j 的距离变短
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                // @kind compare
                // @focus dist[i][j], dist[i][k], dist[k][j]
                if (dist[i][k] + dist[k][j] < dist[i][j]) {
                    // @kind write
                    // @note 借道 k 更短：刷新 dist[i][j]
                    dist[i][j] = dist[i][k] + dist[k][j];
                }
            }
        }
    }
    // @note 三重循环结束后，dist[i][j] 就是 i 到 j 的最短距离
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            cout << dist[i][j] << " ";
        }
        cout << "\n";
    }
    return 0;
}
