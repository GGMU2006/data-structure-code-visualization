#include <stdio.h>
#include <stdlib.h>

typedef struct BiTNode {
    int data;
    struct BiTNode *lchild;
    struct BiTNode *rchild;
    int ltag; /* 0 表示孩子，1 表示前驱线索 */
    int rtag; /* 0 表示孩子，1 表示后继线索 */
} BiTNode;

// @panel root kind=tree label=中序线索二叉树
// @panel seq kind=array label=中序序列 seq count=cnt
int seq[20];
int cnt = 0;
BiTNode *pre = NULL;

/* 按先序序列建树：-1 表示空子树；线索标记先全部置 0 */
BiTNode *build() {
    int x = -1;
    scanf("%d", &x);
    // @note 读到 -1 表示空子树，返回 NULL
    if (x == -1) {
        return NULL;
    }
    BiTNode *p = (BiTNode *)malloc(sizeof(BiTNode));
    p->data = x;
    p->ltag = 0;
    p->rtag = 0;
    p->lchild = build();
    p->rchild = build();
    return p;
}

/* 中序线索化：在遍历过程中把空指针改成线索 */
void inThread(BiTNode *p) {
    if (p == NULL) {
        return;
    }
    // @note 先线索化左子树
    inThread(p->lchild);
    if (p->lchild == NULL) {
        // @note 左孩子为空：把它改成指向中序前驱的线索，ltag 置 1
        // @kind write
        // @focus p->lchild, pre
        p->lchild = pre;
        p->ltag = 1;
    }
    if (pre != NULL && pre->rchild == NULL) {
        // @note 前驱的右孩子为空：把它改成指向当前结点 p 的后继线索
        // @kind write
        // @focus pre->rchild
        pre->rchild = p;
        pre->rtag = 1;
    }
    pre = p;
    // @note 最后线索化右子树
    inThread(p->rchild);
}

/* 中序下的第一个结点：一路向左走到没有左孩子为止 */
BiTNode *firstNode(BiTNode *p) {
    while (p != NULL && p->ltag == 0) {
        p = p->lchild;
    }
    return p;
}

/* 中序后继：有右孩子就找右子树最左结点，否则顺着右线索走 */
BiTNode *nextNode(BiTNode *p) {
    if (p->rtag == 1) {
        return p->rchild;
    }
    return firstNode(p->rchild);
}

int main() {
    // @note 先建一棵普通的二叉树，此时 ltag/rtag 全为 0
    // @focus root
    BiTNode *root = build();
    // @note 用全局 pre 记录中序前驱，边遍历边穿线索
    inThread(root);
    printf("threaded inorder: ");
    // @note 线索化之后不用递归也不用栈，顺着后继线索就能走完中序
    BiTNode *p = firstNode(root);
    while (p != NULL) {
        cnt = cnt + 1;
        // @kind visit
        // @focus seq[cnt-1]
        seq[cnt - 1] = p->data;
        printf("%d ", p->data);
        p = nextNode(p);
    }
    printf("\n");
    return 0;
}
