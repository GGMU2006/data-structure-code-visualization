#include <iostream>

using namespace std;

typedef struct Edge {
    int u;
    int v;
    int w;
} Edge;

// @panel E kind=graphEdges label=边表（按权值升序） u=u v=v w=w state=chosen
Edge E[10];
// @panel parent kind=forest label=并查集森林（父数组）
int parent[6];
int chosen[10];
int n;

int find(int x) {
    // @note 沿父指针走到根；顺手把 x 挂到爷爷结点上，路径减半
    while (parent[x] != x) {
        // @focus parent[x], x
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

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
    // @note 第一步：把 m 条边按权值升序排好，Kruskal 完全按这个顺序挑边
    for (int i = 0; i < m - 1; i++) {
        for (int j = 0; j < m - 1 - i; j++) {
            // @kind compare
            // @focus E[j].w, E[j+1].w
            if (E[j].w > E[j + 1].w) {
                int tu = E[j].u;
                int tv = E[j].v;
                int tw = E[j].w;
                // @kind swap
                // @note 交换相邻两条边，让权值更小的排到前面
                E[j].u = E[j + 1].u;
                E[j].v = E[j + 1].v;
                E[j].w = E[j + 1].w;
                E[j + 1].u = tu;
                E[j + 1].v = tv;
                E[j + 1].w = tw;
            }
        }
    }
    // @note 并查集初始化：每个顶点各自成一个集合，父指针指向自己
    for (int i = 0; i < n; i++) {
        parent[i] = i;
    }
    int total = 0;
    int picked = 0;
    // @note 从小到大看每条边：两端不在同一集合，这条边才不会成环
    for (int k = 0; k < m && picked < n - 1; k++) {
        int ru = find(E[k].u);
        int rv = find(E[k].v);
        // @kind compare
        // @focus ru, rv, parent[ru]
        if (ru != rv) {
            // @kind select
            // @note 合并两个集合，把这条边标记为已选（图上高亮）
            parent[ru] = rv;
            chosen[k] = 1;
            total = total + E[k].w;
            picked++;
            cout << E[k].u << " - " << E[k].v << " : " << E[k].w << "\n";
        }
    }
    // @note 选够 n-1 条边，累计权值就是最小生成树的代价
    cout << "total = " << total << "\n";
    return 0;
}
