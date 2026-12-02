#include <iostream>

using namespace std;

// 邻接矩阵：G[i][j] 表示顶点 i 到顶点 j 的边权，0 表示没有边
// @panel G kind=graphMatrix label=邻接矩阵 directed=0 weighted=1
int G[6][6];

int main() {
    int n, m;
    cin >> n >> m;
    // @note 先清零 n×n 矩阵：0 就是“两个顶点之间没有边”的标记
    for (int i = 0; i < n; i++) {
        // @focus i, j, G[i][j]
        for (int j = 0; j < n; j++) {
            G[i][j] = 0;
        }
    }
    // @note 依次读入 m 条边，每条边给出起点 u、终点 v 与权值 w
    for (int k = 0; k < m; k++) {
        int u, v, w;
        // @focus u, v, w
        cin >> u >> v >> w;
        // @kind write
        // @focus G[u][v], G[v][u]
        // @note 无向图的边要写进对称的两个位置：G[u][v] 和 G[v][u]
        G[u][v] = w;
        G[v][u] = w;
    }
    // @note 逐行输出矩阵：第 i 行第 j 列就是顶点 i 与 j 之间的权值
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            // @focus G[i][j]
            cout << G[i][j] << " ";
        }
        cout << "\n";
    }
    return 0;
}
