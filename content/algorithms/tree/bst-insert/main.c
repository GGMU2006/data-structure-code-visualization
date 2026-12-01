#include <stdio.h>
#include <stdlib.h>

typedef struct BiTNode {
    int data;
    struct BiTNode *lchild;
    struct BiTNode *rchild;
} BiTNode;

// @panel root kind=tree label=二叉排序树
// @panel seq kind=array label=中序序列 seq count=cnt
int seq[20];
int cnt = 0;

/* 递归插入：比当前结点小往左走，大往右走，相等不重复插入 */
BiTNode *insert(BiTNode *p, int x) {
    if (p == NULL) {
        // @note 走到空位置，说明这里就是插入点，申请一个新叶子结点
        BiTNode *node = (BiTNode *)malloc(sizeof(BiTNode));
        node->data = x;
        node->lchild = NULL;
        node->rchild = NULL;
        return node;
    }
    // @kind compare
    // @focus x, p->data
    if (x < p->data) {
        // @note x 比当前结点小，插入位置一定在左子树
        p->lchild = insert(p->lchild, x);
    } else if (x > p->data) {
        // @note x 比当前结点大，插入位置一定在右子树
        p->rchild = insert(p->rchild, x);
    }
    // @note 相等时什么也不做，返回原结点
    return p;
}

void inorder(BiTNode *p) {
    if (p == NULL) {
        return;
    }
    inorder(p->lchild);
    cnt = cnt + 1;
    // @kind visit
    // @focus seq[cnt-1]
    seq[cnt - 1] = p->data;
    printf("%d ", p->data);
    inorder(p->rchild);
}

int main() {
    int n;
    scanf("%d", &n);
    BiTNode *root = NULL;
    // @note 依次读入 n 个关键字，每个都从根开始比较后插入
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        // @kind write
        // @focus root
        root = insert(root, x);
    }
    printf("inorder: ");
    // @note 中序遍历二叉排序树，输出必然是递增有序的
    inorder(root);
    printf("\n");
    return 0;
}
