#include <stdio.h>
#include <stdlib.h>

typedef struct BiTNode {
    int data;
    struct BiTNode *lchild;
    struct BiTNode *rchild;
} BiTNode;

// @panel root kind=tree label=二叉树
// @panel seq kind=array label=访问序列 seq count=cnt
int seq[20];
int cnt = 0;

/* 按先序序列建树：先读根，再递归读左右子树，-1 表示空子树 */
BiTNode *build() {
    int x = -1;
    scanf("%d", &x);
    // @note 读到 -1 说明这个位置是空子树，返回 NULL 结束本次递归
    if (x == -1) {
        return NULL;
    }
    // @note 先申请根结点，再分别递归建立左子树和右子树
    BiTNode *p = (BiTNode *)malloc(sizeof(BiTNode));
    p->data = x;
    p->lchild = build();
    p->rchild = build();
    return p;
}

void preorder(BiTNode *p) {
    if (p == NULL) {
        return;
    }
    // @note 前序遍历第一步：访问根结点，把它的值记进访问序列
    cnt = cnt + 1;
    // @kind visit
    // @focus seq[cnt-1]
    seq[cnt - 1] = p->data;
    printf("%d ", p->data);
    // @note 第二步：整棵地遍历左子树
    // @focus p->lchild
    preorder(p->lchild);
    // @note 第三步：整棵地遍历右子树
    // @focus p->rchild
    preorder(p->rchild);
}

int main() {
    // @note 先序建树：根、左、右，遇到 -1 就回退一层
    // @focus root
    BiTNode *root = build();
    printf("preorder: ");
    // @note 从根出发做前序遍历，顺序永远是“根 -> 左 -> 右”
    preorder(root);
    printf("\n");
    return 0;
}
