#include <iostream>

using namespace std;

// @panel G kind=graphMatrix label=邻接矩阵 directed=0 weighted=0 visited=visited
int G[5][5];
// @panel visited kind=array label=visited 数组 count=n
int visited[5];
int n;

// @note dfs(u)：先访问并标记 u，再沿矩阵找第一个未访问的邻居钻进去
void dfs(int u) {
    visited[u] = 1;
    // @kind visit
    // @focus u, visited[u]
    cout << u << " ";
    for (int v = 0; v < n; v++) {
        // @kind compare
        // @focus G[u][v], visited[v]
        if (G[u][v] == 1 && visited[v] == 0) {
            // @note 发现未访问邻居 v：立即递归，一条路走到底
            dfs(v);
        }
    }
    // @note u 的邻居都处理完，函数返回、回溯到上一层顶点
    return;
}

int main() {
    int m;
    cin >> n >> m;
    for (int k = 0; k < m; k++) {
        int u, v;
        cin >> u >> v;
        // @kind write
        // @focus G[u][v], G[v][u]
        // @note 无向无权图：对称写入 1
        G[u][v] = 1;
        G[v][u] = 1;
    }
    // @note 从顶点 0 发起一次 DFS，递归栈由系统函数调用栈维护
    dfs(0);
    cout << "\n";
    return 0;
}
