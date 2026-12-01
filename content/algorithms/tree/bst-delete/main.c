#include <stdio.h>
#include <stdlib.h>

typedef struct BiTNode {
    int data;
    struct BiTNode *lchild;
    struct BiTNode *rchild;
} BiTNode;

// @panel root kind=tree label=二叉排序树
BiTNode *insert(BiTNode *p, int x) {
    if (p == NULL) {
        BiTNode *node = (BiTNode *)malloc(sizeof(BiTNode));
        node->data = x;
        node->lchild = NULL;
        node->rchild = NULL;
        return node;
    }
    // @note 建树规则：小的放左边，大的放右边
    if (x < p->data) {
        p->lchild = insert(p->lchild, x);
    } else if (x > p->data) {
        p->rchild = insert(p->rchild, x);
    }
    return p;
}

/* 删除 key，返回删除后的子树根 */
BiTNode *del(BiTNode *p, int key) {
    if (p == NULL) {
        return NULL;
    }
    // @kind compare
    // @focus key, p->data
    if (key < p->data) {
        // @note 目标在左子树，删完把新的左孩子接回来
        p->lchild = del(p->lchild, key);
    } else if (key > p->data) {
        // @note 目标在右子树，删完把新的右孩子接回来
        p->rchild = del(p->rchild, key);
    } else {
        // @note 情况一：没有左孩子，直接用右孩子顶替自己
        if (p->lchild == NULL) {
            // @kind write
            // @focus p->rchild
            return p->rchild;
        }
        // @note 情况二：没有右孩子，直接用左孩子顶替自己
        if (p->rchild == NULL) {
            return p->lchild;
        }
        // @note 情况三：左右孩子都有，用右子树的最小结点（中序后继）替换
        BiTNode *q = p->rchild;
        while (q->lchild != NULL) {
            q = q->lchild;
        }
        // @kind write
        // @focus q->data
        p->data = q->data;
        // @note 再到右子树中把那个后继结点删掉，它一定没有左孩子
        p->rchild = del(p->rchild, q->data);
    }
    return p;
}

void inorder(BiTNode *p) {
    if (p == NULL) {
        return;
    }
    inorder(p->lchild);
    printf("%d ", p->data);
    inorder(p->rchild);
}

int main() {
    int n;
    scanf("%d", &n);
    BiTNode *root = NULL;
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        root = insert(root, x);
    }
    int key;
    scanf("%d", &key);
    printf("inorder before: ");
    // @note 删除前的中序序列是有序的
    inorder(root);
    printf("\n");
    // @note 删除后仍要保持二叉排序树的有序性
    // @focus root
    root = del(root, key);
    printf("inorder after: ");
    inorder(root);
    printf("\n");
    return 0;
}
