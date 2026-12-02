#include <iostream>

using namespace std;

// @panel G kind=graphMatrix label=有向图 AOV 网 directed=1 weighted=0
int G[6][6];
// @panel indeg kind=array label=入度数组 count=n
int indeg[6];
// @panel S kind=stackQueue label=零入度栈 top=top orientation=vertical
int S[8];
int n;

int main() {
    int m;
    cin >> n >> m;
    for (int k = 0; k < m; k++) {
        int u, v;
        cin >> u >> v;
        // @kind write
        // @focus G[u][v], indeg[v]
        // @note 有向边 u→v：矩阵只写一个方向，同时把 v 的入度加 1
        G[u][v] = 1;
        indeg[v] = indeg[v] + 1;
    }
    // @note 入度为 0 的顶点没有前驱，先把它们全部压栈
    int top = -1;
    for (int i = 0; i < n; i++) {
        // @focus indeg[i], top
        if (indeg[i] == 0) {
            top++;
            S[top] = i;
        }
    }
    int cnt = 0;
    // @note 反复弹栈：输出 u，并把 u 的每个后继入度减 1
    while (top >= 0) {
        int u = S[top];
        // @kind visit
        // @focus u, top
        top--;
        cnt++;
        cout << u << " ";
        for (int v = 0; v < n; v++) {
            // @kind compare
            // @focus G[u][v], indeg[v]
            if (G[u][v] == 1) {
                indeg[v] = indeg[v] - 1;
                if (indeg[v] == 0) {
                    // @note 后继 v 的入度减到 0，前驱都输出了，入栈等待输出
                    top++;
                    S[top] = v;
                }
            }
        }
    }
    cout << "\n";
    // @note 输出的顶点少于 n，说明剩下的顶点互相等待：图中有环
    if (cnt < n) {
        cout << "cycle\n";
    }
    return 0;
}
