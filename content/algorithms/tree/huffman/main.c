#include <stdio.h>
#include <stdlib.h>

typedef struct HTNode {
    int weight;
    struct HTNode *lchild;
    struct HTNode *rchild;
} HTNode;

// @panel root kind=tree label=哈夫曼树
// @panel wt kind=array label=权值表 wt bars=1 count=cnt
int wt[40];
HTNode *nodes[40];
int used[40];
int cnt = 0;
int wpl = 0;
char code[20];

/* 从根往下走，左 0 右 1；到叶子就输出编码并累加权值×深度 */
void encode(HTNode *p, int depth) {
    if (p == NULL) {
        return;
    }
    // @note 走到叶子：根到叶子的 0/1 路径就是该字符的哈夫曼编码
    if (p->lchild == NULL && p->rchild == NULL) {
        code[depth] = 0;
        // @kind visit
        // @focus p->weight
        printf("%d:%s ", p->weight, code);
        wpl = wpl + p->weight * depth;
        return;
    }
    // @note 往左走一位记 0
    code[depth] = '0';
    encode(p->lchild, depth + 1);
    // @note 往右走一位记 1
    code[depth] = '1';
    encode(p->rchild, depth + 1);
}

int main() {
    int n;
    scanf("%d", &n);
    // @note 输入保护：没有读到 n 或 n 非正时直接提示，避免后面 cnt-1 越界
    if (n <= 0) {
        printf("input n first\n");
        return 0;
    }
    // @note 每个权值先各自成为一棵只有一个结点的树
    for (int i = 0; i < n; i++) {
        scanf("%d", &wt[i]);
        HTNode *leaf = (HTNode *)malloc(sizeof(HTNode));
        leaf->weight = wt[i];
        leaf->lchild = NULL;
        leaf->rchild = NULL;
        nodes[i] = leaf;
        used[i] = 1;
    }
    cnt = n;
    // @note 一共要合并 n-1 次，每次挑两棵权值最小的树
    // @focus cnt
    for (int k = 1; k < n; k++) {
        int min1 = -1;
        int min2 = -1;
        for (int i = 0; i < cnt; i++) {
            if (used[i] == 1) {
                if (min1 == -1 || wt[i] < wt[min1]) {
                    min2 = min1;
                    min1 = i;
                } else if (min2 == -1 || wt[i] < wt[min2]) {
                    min2 = i;
                }
            }
        }
        // @kind select
        // @focus wt[min1], wt[min2]
        // @note 合并最小的两棵树：新结点权值为两者之和，左右孩子就是它们
        HTNode *parent = (HTNode *)malloc(sizeof(HTNode));
        parent->weight = wt[min1] + wt[min2];
        parent->lchild = nodes[min1];
        parent->rchild = nodes[min2];
        used[min1] = 0;
        used[min2] = 0;
        wt[cnt] = parent->weight;
        nodes[cnt] = parent;
        used[cnt] = 1;
        cnt = cnt + 1;
    }
    // @note 最后剩下的唯一结点就是根，权值等于所有叶子权值之和
    HTNode *root = NULL;
    root = nodes[cnt - 1];
    // @focus root
    printf("codes: ");
    encode(root, 0);
    printf("\n");
    // @note 带权路径长度 WPL = 各叶子权值 × 叶子深度 之和
    printf("WPL = %d\n", wpl);
    return 0;
}
