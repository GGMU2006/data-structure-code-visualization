#include <stdio.h>
#include <stdlib.h>

typedef struct BiTNode {
    int data;
    struct BiTNode *lchild;
    struct BiTNode *rchild;
} BiTNode;

// @panel root kind=tree label=二叉排序树
// @panel path kind=array label=查找路径 path count=pcnt
int path[20];
int pcnt = 0;
BiTNode *insert(BiTNode *p, int x) {
    if (p == NULL) {
        BiTNode *node = (BiTNode *)malloc(sizeof(BiTNode));
        node->data = x;
        node->lchild = NULL;
        node->rchild = NULL;
        return node;
    }
    // @note 建树时同样按“小往左、大往右”的规则落位
    if (x < p->data) {
        p->lchild = insert(p->lchild, x);
    } else if (x > p->data) {
        p->rchild = insert(p->rchild, x);
    }
    return p;
}

/* 查找 key：一路比较，打印经过的每个结点 */
BiTNode *search(BiTNode *p, int key) {
    while (p != NULL) {
        pcnt = pcnt + 1;
        // @kind write
        // @focus path[pcnt-1]
        // @note 把当前结点记入查找路径，再与 key 比较
        path[pcnt - 1] = p->data;
        printf("%d ", p->data);
        // @kind compare
        // @focus key, p->data
        if (key == p->data) {
            // @note 相等，查找成功，返回当前结点
            return p;
        }
        // @note 目标更小就走左孩子，更大就走右孩子，每步只走一条路
        if (key < p->data) {
            p = p->lchild;
        } else {
            p = p->rchild;
        }
    }
    // @note 走到空指针，说明树中没有这个关键字
    return NULL;
}

int main() {
    int n;
    scanf("%d", &n);
    BiTNode *root = NULL;
    // @note 先按输入序列建一棵二叉排序树
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        root = insert(root, x);
    }
    int key;
    scanf("%d", &key);
    printf("path: ");
    // @note 查找时依次比较的结点就是查找路径，长度不超过树高
    // @focus root, key
    BiTNode *pos = search(root, key);
    printf("\n");
    // @kind answer
    // @focus pos
    if (pos != NULL) {
        printf("found %d\n", key);
    } else {
        printf("not found %d\n", key);
    }
    return 0;
}
