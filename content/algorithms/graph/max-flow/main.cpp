#include <iostream>

using namespace std;

#define INF 999

// @panel cap kind=matrix rows=n cols=n label=残余容量矩阵
int cap[6][6];
// @panel flow kind=matrix rows=n cols=n label=实际流量矩阵
int flow[6][6];
// @panel pre kind=array count=n label=BFS 前驱
int pre[6];
bool vis[6];
int q[20];
int n;
int s;
int t;

int main() {
    int m;
    cin >> n >> m >> s >> t;
    for (int k = 0; k < m; k++) {
        int u, v, w;
        cin >> u >> v >> w;
        // @kind write
        // @focus cap[u][v]
        // @note 建图：正向边记容量，反向边初始为 0，等流量推过去后它才有值
        cap[u][v] = cap[u][v] + w;
    }
    int maxflow = 0;
    bool more = true;
    // @note 每轮用 BFS 在残量网络里找一条从源点 s 到汇点 t 的最短增广路
    while (more) {
        for (int i = 0; i < n; i++) {
            vis[i] = false;
            pre[i] = -1;
        }
        int front = 0;
        int rear = 0;
        // @kind visit
        // @focus q[rear], vis[s]
        q[rear] = s;
        rear++;
        vis[s] = true;
        // @note BFS 只沿残量大于 0 的边走，所以找到的增广路边数最少
        while (front < rear) {
            int u = q[front];
            // @kind visit
            // @focus u, front
            front++;
            for (int v = 0; v < n; v++) {
                // @kind compare
                // @focus cap[u][v], vis[v]
                // @note 残量 cap[u][v] > 0 且 v 未访问：记下前驱并把 v 入队
                if (cap[u][v] > 0 && !vis[v]) {
                    vis[v] = true;
                    pre[v] = u;
                    q[rear] = v;
                    rear++;
                }
            }
        }
        if (!vis[t]) {
            // @note 汇点不可达，残量网络里没有增广路，当前流已经最大
            more = false;
        } else {
            int add = INF;
            // @note 沿 pre 从汇点回溯到源点，路径上最小的残量就是本次能推的流量
            for (int v = t; v != s; v = pre[v]) {
                int u = pre[v];
                // @kind compare
                // @focus cap[u][v], add
                if (cap[u][v] < add) {
                    add = cap[u][v];
                }
            }
            // @note 沿原路推 add：正向残量减 add，反向残量加 add（给以后留反悔边）
            for (int v = t; v != s; v = pre[v]) {
                int u = pre[v];
                // @kind write
                // @focus flow[u][v], flow[v][u], cap[u][v], cap[v][u]
                flow[u][v] = flow[u][v] + add;
                flow[v][u] = flow[v][u] - add;
                cap[u][v] = cap[u][v] - add;
                cap[v][u] = cap[v][u] + add;
            }
            maxflow = maxflow + add;
            // @note 每成功增广一次，就输出这条增广路推过去的流量
            cout << "augment " << add << "\n";
        }
    }
    // @kind answer
    // @focus maxflow
    // @note 再也找不到增广路，累计的 maxflow 就是最大流
    cout << "maxflow = " << maxflow << "\n";
    return 0;
}
