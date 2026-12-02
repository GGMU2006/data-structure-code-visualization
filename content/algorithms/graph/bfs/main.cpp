#include <iostream>

using namespace std;

// @panel G kind=graphMatrix label=邻接矩阵 directed=0 weighted=0 visited=visited
int G[6][6];
// @panel visited kind=array label=visited 数组 count=n
int visited[6];
// @panel Q kind=stackQueue label=队列 front=front rear=rear
int Q[8];
int n;

int main() {
    int m;
    cin >> n >> m;
    for (int k = 0; k < m; k++) {
        int u, v;
        cin >> u >> v;
        // @kind write
        // @focus G[u][v], G[v][u]
        // @note 无权图有边就记 1；无向图要写对称的两个格子
        G[u][v] = 1;
        G[v][u] = 1;
    }
    int front = 0;
    int rear = 0;
    // @note 起点 0 先标记已访问，再入队；入队即视为“已发现”
    visited[0] = 1;
    // @focus Q[rear], visited[0]
    Q[rear] = 0;
    rear++;
    // @note 队列非空就出队一个顶点，把它的未访问邻居全部入队
    while (front < rear) {
        int u = Q[front];
        // @kind visit
        // @focus u, front
        // @note 队头出队并输出：出队顺序就是 BFS 的访问序列
        front++;
        cout << u << " ";
        for (int v = 0; v < n; v++) {
            // @kind compare
            // @focus G[u][v], visited[v]
            if (G[u][v] == 1 && visited[v] == 0) {
                // @note 邻居 v 第一次被发现：置 visited 后立刻进队
                visited[v] = 1;
                Q[rear] = v;
                rear++;
            }
        }
    }
    cout << "\n";
    return 0;
}
