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

/* 按先序序列建树：-1 表示空子树 */
BiTNode *build() {
    int x = -1;
    scanf("%d", &x);
    // @note 读到 -1 表示空子树，直接返回 NULL
    if (x == -1) {
        return NULL;
    }
    // @note 根结点先建好，左右子树交给递归
    BiTNode *p = (BiTNode *)malloc(sizeof(BiTNode));
    p->data = x;
    p->lchild = build();
    p->rchild = build();
    return p;
}

void postorder(BiTNode *p) {
    if (p == NULL) {
        return;
    }
    // @note 后序第一步：先遍历左子树
    // @focus p->lchild
    postorder(p->lchild);
    // @note 第二步：再遍历右子树
    // @focus p->rchild
    postorder(p->rchild);
    // @note 第三步：左右子树都处理完，最后才访问根结点
    cnt = cnt + 1;
    // @kind visit
    // @focus seq[cnt-1]
    seq[cnt - 1] = p->data;
    printf("%d ", p->data);
}

int main() {
    // @note 用先序序列（-1 表示空）建立二叉树
    // @focus root
    BiTNode *root = build();
    printf("postorder: ");
    // @note 后序遍历：左 -> 右 -> 根，根总是最后被访问
    postorder(root);
    printf("\n");
    return 0;
}
