#include <stdio.h>
#include <stdlib.h>

typedef struct BiTNode {
    int data;
    struct BiTNode *lchild;
    struct BiTNode *rchild;
} BiTNode;

// @panel root kind=tree label=AVL 树
// @panel seq kind=array label=先序结果 seq count=cnt
int seq[20];
int cnt = 0;
int kind = 0; /* 1=LL 2=RR 3=LR 4=RL */

/* 求子树高度，空树高度为 0 */
int height(BiTNode *p) {
    if (p == NULL) {
        return 0;
    }
    int lh = height(p->lchild);
    int rh = height(p->rchild);
    return (lh > rh ? lh : rh) + 1;
}
/* 右旋：左孩子上位，左孩子的右子树挂到原根的左边 */
BiTNode *rotateRight(BiTNode *p) {
    // @note 右旋的关键三步：先抓住左孩子 q，再改两条指针
    // @kind write
    // @focus p, q
    BiTNode *q = p->lchild;
    p->lchild = q->rchild;
    q->rchild = p;
    return q;
}

/* 左旋：右孩子上位，右孩子的左子树挂到原根的右边 */
BiTNode *rotateLeft(BiTNode *p) {
    // @note 左旋与右旋完全对称：右孩子 q 上升为新的根
    // @kind write
    // @focus p, q
    BiTNode *q = p->rchild;
    p->rchild = q->lchild;
    q->lchild = p;
    return q;
}
BiTNode *insert(BiTNode *p, int x) {
    if (p == NULL) {
        BiTNode *node = (BiTNode *)malloc(sizeof(BiTNode));
        node->data = x;
        node->lchild = NULL;
        node->rchild = NULL;
        return node;
    }
    // @note 先按二叉排序树的规则递归插入
    if (x < p->data) {
        p->lchild = insert(p->lchild, x);
    } else if (x > p->data) {
        p->rchild = insert(p->rchild, x);
    } else {
        return p;
    }
    // @note 回溯时算左右子树高度差，绝对值超过 1 就必须旋转
    int balance = height(p->lchild) - height(p->rchild);
    // @kind compare
    // @focus balance
    if (balance > 1 && x < p->lchild->data) {
        // @note LL 型：插在左孩子的左边，对 p 做一次右旋
        kind = 1;
        return rotateRight(p);
    }
    if (balance < -1 && x > p->rchild->data) {
        // @note RR 型：插在右孩子的右边，对 p 做一次左旋
        kind = 2;
        return rotateLeft(p);
    }
    if (balance > 1 && x > p->lchild->data) {
        // @note LR 型：先对左孩子左旋，再对 p 右旋
        kind = 3;
        p->lchild = rotateLeft(p->lchild);
        return rotateRight(p);
    }
    if (balance < -1 && x < p->rchild->data) {
        // @note RL 型：先对右孩子右旋，再对 p 左旋
        kind = 4;
        p->rchild = rotateRight(p->rchild);
        return rotateLeft(p);
    }
    return p;
}

void preorder(BiTNode *p) {
    if (p == NULL) {
        return;
    }
    cnt = cnt + 1;
    // @kind visit
    // @focus seq[cnt-1]
    seq[cnt - 1] = p->data;
    printf("%d ", p->data);
    preorder(p->lchild);
    preorder(p->rchild);
}
int main() {
    BiTNode *root = NULL;
    // @note 四组三个关键字，分别制造 LL / RR / LR / RL 四种失衡
    for (int g = 0; g < 4; g++) {
        root = NULL;
        kind = 0;
        for (int i = 0; i < 3; i++) {
            int x;
            scanf("%d", &x);
            // @focus root
            root = insert(root, x);
        }
        cnt = 0;
        // @kind answer
        if (kind == 1) printf("LL case: ");
        if (kind == 2) printf("RR case: ");
        if (kind == 3) printf("LR case: ");
        if (kind == 4) printf("RL case: ");
        // @note 四种失衡旋转后都变成同一棵平衡树：20 为根，10 和 30 为左右孩子
        preorder(root);
        printf("\n");
    }
    return 0;
}
