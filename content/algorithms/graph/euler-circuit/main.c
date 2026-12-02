#include <stdio.h>

typedef struct Edge {
    int u;
    int v;
} Edge;

// @panel E kind=graphEdges u=u v=v state=used label=无向边表（绿色=已走过）
Edge E[8];
// @panel S kind=stackQueue top=top orientation=vertical label=Hierholzer 栈
int S[9];
// @panel path kind=array count=plen label=路径（出栈顺序）
int path[9];
int deg[7];
int used[8];
int n;
int m;
int plen;

int main() {
    scanf("%d %d", &n, &m);
    for (int k = 0; k < m; k++) {
        int u, v;
        scanf("%d %d", &u, &v);
        E[k].u = u;
        E[k].v = v;
        // @kind write
        // @focus deg[u], deg[v]
        // @note 无向边给两端各加 1 度；used 默认 0，表示这条边还没走过
        deg[u] = deg[u] + 1;
        deg[v] = deg[v] + 1;
    }
    // @note 统计奇度顶点：0 个能走欧拉回路，2 个能走欧拉路径，其它数量无解
    int odd = 0;
    int start = 0;
    for (int i = 0; i < n; i++) {
        // @kind compare
        // @focus deg[i], i
        if (deg[i] % 2 == 1) {
            if (odd == 0) {
                start = i;
            }
            odd++;
        }
    }
    if (odd != 0 && odd != 2) {
        // @kind answer
        // @note 奇度顶点不是 0 或 2 个，一笔画不存在，直接输出提示
        printf("no euler path\n");
        return 0;
    }
    int top = 0;
    S[top] = start;
    // @note 从起点出发不断沿未用边走，栈里保存当前这条不断深入的路径
    while (top >= 0) {
        int u = S[top];
        int nxt = -1;
        int k = 0;
        // @note 在边表里找一条与 u 相连、used 仍为 0 的边
        while (k < m && nxt == -1) {
            // @kind compare
            // @focus E[k], used[k], k
            if (used[k] == 0) {
                if (E[k].u == u) {
                    nxt = E[k].v;
                    used[k] = 1;
                } else if (E[k].v == u) {
                    nxt = E[k].u;
                    used[k] = 1;
                }
            }
            k++;
        }
        if (nxt != -1) {
            // @kind visit
            // @focus S[top], used[k-1], nxt
            // @note 找到未用边：标记消费，把另一端压栈，继续往前深入
            top++;
            S[top] = nxt;
        } else {
            // @kind write
            // @focus S[top], path[plen]
            // @note 无路可走：弹栈并把顶点记进 path，之后回退到还有边的顶点继续
            top--;
            path[plen] = u;
            plen++;
        }
    }
    // @note path 里存的是出栈顺序，倒过来才是真正的欧拉路；边没用完说明图不连通
    if (plen != m + 1) {
        // @kind answer
        // @note 只消费了一部分边，剩下的边不在同一个连通块，无法一笔画
        printf("no euler path\n");
        return 0;
    }
    // @kind answer
    // @note 倒序输出 path，得到从起点出发的欧拉回路/路径顶点序列
    for (int i = plen - 1; i >= 0; i--) {
        printf("%d", path[i]);
        if (i > 0) {
            printf(" ");
        }
    }
    printf("\n");
    return 0;
}
