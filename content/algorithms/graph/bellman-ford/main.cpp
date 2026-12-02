#include <iostream>

using namespace std;

#define INF 9999

typedef struct Edge {
    int u;
    int v;
    int w;
} Edge;

// @panel E kind=graphEdges label=边表（可含负权） u=u v=v w=w
Edge E[10];
// @panel dist kind=array label=最短距离 dist count=n
int dist[5];
int n;

int main() {
    int m;
    cin >> n >> m;
    for (int k = 0; k < m; k++) {
        int u, v, w;
        cin >> u >> v >> w;
        E[k].u = u;
        E[k].v = v;
        E[k].w = w;
    }
    // @note 初始化：源点 0 的距离为 0，其余顶点先当作无穷
    for (int i = 0; i < n; i++) {
        // @focus dist[i]
        dist[i] = INF;
    }
    dist[0] = 0;
    // @note 最多做 n-1 轮，每轮把 m 条边全部松弛一遍
    for (int t = 0; t < n - 1; t++) {
        bool changed = false;
        for (int k = 0; k < m; k++) {
            int u = E[k].u;
            int v = E[k].v;
            int w = E[k].w;
            // @kind compare
            // @focus dist[u], dist[v], w
            // @note 松弛：dist[u] + w 比 dist[v] 小，就沿这条边抄近路
            if (dist[u] != INF && dist[u] + w < dist[v]) {
                // @kind write
                dist[v] = dist[u] + w;
                changed = true;
            }
        }
        // @note 本轮一次都没更新，说明已经收敛，提前结束
        if (!changed) break;
    }
    // @note 因为每次都遍历全部边，负权边也能被正确利用
    for (int i = 0; i < n; i++) {
        // @focus dist[i], i
        cout << dist[i] << " ";
    }
    cout << "\n";
    return 0;
}
