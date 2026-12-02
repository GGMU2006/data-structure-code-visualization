#include <iostream>

using namespace std;

typedef struct Edge {
    int u;
    int v;
    int w;
} Edge;

// @panel E kind=graphEdges label=AOE 网 u=u v=v w=w state=crit
Edge E[8];
// @panel ve kind=array label=最早发生时间 ve count=n
int ve[6];
// @panel vl kind=array label=最迟发生时间 vl count=n
int vl[6];
int indeg[6];
int topo[6];
int crit[8];
int S[8];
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
        // @note 建图的同时统计每个顶点的入度
        indeg[v] = indeg[v] + 1;
    }
    // @note 拓扑排序：入度为 0 的顶点先入栈
    int top = -1;
    for (int i = 0; i < n; i++) {
        // @focus indeg[i], top
        if (indeg[i] == 0) {
            top++;
            S[top] = i;
        }
    }
    int cnt = 0;
    while (top >= 0) {
        int u = S[top];
        // @kind visit
        // @focus u, top
        top--;
        topo[cnt] = u;
        cnt++;
        for (int k = 0; k < m; k++) {
            // @focus indeg[E[k].v]
            if (E[k].u == u) {
                int v = E[k].v;
                indeg[v] = indeg[v] - 1;
                if (indeg[v] == 0) {
                    top++;
                    S[top] = v;
                }
            }
        }
    }
    // @note 正向递推：按拓扑序求 ve[v] = max(ve[u] + w)
    for (int t = 0; t < n; t++) {
        int u = topo[t];
        for (int k = 0; k < m; k++) {
            // @kind compare
            // @focus ve[u], ve[E[k].v]
            if (E[k].u == u && ve[u] + E[k].w > ve[E[k].v]) {
                // @note 找到了更晚的到达方式，更新后继的最早发生时间
                ve[E[k].v] = ve[u] + E[k].w;
            }
        }
    }
    // @note 工期 = 所有 ve 的最大值，也是汇点的最早发生时间
    int total = 0;
    for (int i = 0; i < n; i++) {
        if (ve[i] > total) total = ve[i];
    }
    // @note 逆向递推：vl 先全部压成工期，再按逆拓扑序求 vl[u] = min(vl[v] - w)
    for (int i = 0; i < n; i++) {
        vl[i] = total;
    }
    for (int t = n - 1; t >= 0; t--) {
        int u = topo[t];
        for (int k = 0; k < m; k++) {
            if (E[k].u == u && vl[E[k].v] - E[k].w < vl[u]) {
                vl[u] = vl[E[k].v] - E[k].w;
            }
        }
    }
    // @note 活动 (u,v) 最早开始 ve[u]、最迟开始 vl[v]-w，两者相等就是关键活动
    for (int k = 0; k < m; k++) {
        // @kind select
        // @focus crit[k], E[k].w
        if (ve[E[k].u] == vl[E[k].v] - E[k].w) {
            crit[k] = 1;
        }
    }
    cout << "ve: ";
    for (int i = 0; i < n; i++) {
        cout << ve[i] << " ";
    }
    cout << "\n";
    cout << "vl: ";
    for (int i = 0; i < n; i++) {
        cout << vl[i] << " ";
    }
    cout << "\n";
    cout << "critical: ";
    for (int k = 0; k < m; k++) {
        if (crit[k] == 1) {
            cout << E[k].u << "-" << E[k].v << " ";
        }
    }
    cout << "\n";
    cout << "duration = " << total << "\n";
    return 0;
}
