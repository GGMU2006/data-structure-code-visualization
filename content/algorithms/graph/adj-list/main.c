#include <stdio.h>
#include <stdlib.h>

// 边表：先按输入顺序把边的三元组存起来，用来驱动画图
typedef struct Edge {
    int u;
    int v;
    int w;
} Edge;

// @panel E kind=graphEdges label=输入边表 u=u v=v w=w
Edge E[8];

// 弧结点：一条邻接边在链表里就是一个弧结点
typedef struct ArcNode {
    int to;
    int w;
    struct ArcNode *next;
} ArcNode;

// @panel cur kind=list label=正在遍历的邻接表 field=next
ArcNode *cur;
ArcNode *head[8];
int n;

int main() {
    int m;
    scanf("%d %d", &n, &m);
    // @note 顶点表初始化：每个顶点的第一条弧都为空
    for (int i = 0; i < n; i++) {
        // @focus head[i]
        head[i] = NULL;
    }
    for (int k = 0; k < m; k++) {
        int u, v, w;
        scanf("%d %d %d", &u, &v, &w);
        E[k].u = u;
        E[k].v = v;
        E[k].w = w;
    }
    // @note 每条无向边拆成两个弧结点，分别头插到两个顶点的链表里
    for (int k = 0; k < m; k++) {
        int u = E[k].u;
        int v = E[k].v;
        int w = E[k].w;
        // @kind write
        // @focus head[u], head[v]
        // @note 为顶点 u 的链表申请一个弧结点，记下邻接点 v 与权值 w
        ArcNode *p = (ArcNode *)malloc(sizeof(ArcNode));
        p->to = v;
        p->w = w;
        p->next = head[u];
        head[u] = p;
        ArcNode *q = (ArcNode *)malloc(sizeof(ArcNode));
        q->to = u;
        q->w = w;
        q->next = head[v];
        head[v] = q;
    }
    // @note 输出每个顶点的邻接表：沿 next 指针把整条链走完
    for (int i = 0; i < n; i++) {
        // @focus head[i], i
        printf("%d:", i);
        cur = head[i];
        while (cur != NULL) {
            // @kind visit
            // @focus cur->to, cur->w
            printf(" (%d,%d)", cur->to, cur->w);
            cur = cur->next;
        }
        printf("\n");
    }
    return 0;
}
