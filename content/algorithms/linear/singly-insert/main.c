#include <stdio.h>
#include <stdlib.h>

typedef struct LNode {
    int data;
    struct LNode *next;
} LNode;

// @panel head kind=list label=单链表 L field=next

int main() {
    int n;
    scanf("%d", &n);
    // @note 先建好带头结点的单链表：head 不动，tail 始终指向表尾
    LNode *head = (LNode *)malloc(sizeof(LNode));
    head->data = 0;
    head->next = NULL;
    LNode *tail = head;
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        LNode *node = (LNode *)malloc(sizeof(LNode));
        node->data = x;
        node->next = NULL;
        // @focus tail->next, node
        // @note 尾插：接到 tail 之后，再让 tail 前移
        tail->next = node;
        tail = node;
    }
    int pos, x;
    scanf("%d %d", &pos, &x);
    // @note 位置合法范围是 1..n+1，越界直接提示，避免走出链表
    if (pos < 1 || pos > n + 1) {
        printf("pos out of range\n");
        return 0;
    }
    LNode *pre = head;
    // @note 从 head 走 pos-1 步，pre 停在插入位置的前驱上
    for (int k = 1; k < pos; k++) {
        // @kind visit
        // @focus pre, pre->data
        pre = pre->next;
    }
    LNode *node = (LNode *)malloc(sizeof(LNode));
    node->data = x;
    // @kind write
    // @focus node->next, pre->next, pre
    // @note 顺序不能反：先让 node 接上后继，再改前驱的 next
    node->next = pre->next;
    pre->next = node;
    // @note 输出插入后的链表
    for (LNode *p = head->next; p != NULL; p = p->next) {
        // @kind visit
        // @focus p->data
        printf("%d ", p->data);
    }
    printf("\n");
    return 0;
}
