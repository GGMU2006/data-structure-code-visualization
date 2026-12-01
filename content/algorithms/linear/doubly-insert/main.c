#include <stdio.h>
#include <stdlib.h>

typedef struct DNode {
    int data;
    struct DNode *prev;
    struct DNode *next;
} DNode;

// @panel head kind=list label=双链表 L field=next prev=prev

int main() {
    int n;
    scanf("%d", &n);
    // @note 双链表每个结点多一个 prev 指针，可以双向游走
    DNode *head = (DNode *)malloc(sizeof(DNode));
    head->data = 0;
    head->prev = NULL;
    head->next = NULL;
    DNode *tail = head;
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        DNode *node = (DNode *)malloc(sizeof(DNode));
        node->data = x;
        node->next = NULL;
        // @note 尾插要同时维护两个方向：node->prev 与 tail->next
        node->prev = tail;
        tail->next = node;
        tail = node;
    }
    int pos, x;
    scanf("%d %d", &pos, &x);
    DNode *pre = head;
    // @note 从头结点走 pos-1 步，找到插入位置的前驱
    for (int k = 1; k < pos; k++) {
        // @focus pre
        pre = pre->next;
    }
    DNode *node = (DNode *)malloc(sizeof(DNode));
    node->data = x;
    // @kind write
    // @focus node->prev, node->next, pre->next
    // @note 接入新结点：先认下前驱与后继，再让两边反过来指向它
    node->prev = pre;
    node->next = pre->next;
    if (pre->next != NULL) {
        // @focus pre->next->prev, node
        pre->next->prev = node;
    }
    pre->next = node;
    // @note 输出插入后的双链表（沿 next 方向）
    for (DNode *p = head->next; p != NULL; p = p->next) {
        // @kind visit
        // @focus p->data
        printf("%d ", p->data);
    }
    printf("\n");
    int dpos;
    scanf("%d", &dpos);
    pre = head;
    // @note 再走一次，找到待删结点的前驱
    for (int k = 1; k < dpos; k++) {
        // @focus pre
        pre = pre->next;
    }
    DNode *q = pre->next;
    // @kind write
    // @focus pre->next, q->next, q->prev
    // @note 摘链：前驱绕过 q，后继的 prev 也要改回前驱
    pre->next = q->next;
    if (q->next != NULL) {
        q->next->prev = pre;
    }
    int del = q->data;
    free(q);
    // @kind write
    // @focus del
    printf("deleted %d\n", del);
    for (DNode *p = head->next; p != NULL; p = p->next) {
        // @kind visit
        // @focus p->data
        printf("%d ", p->data);
    }
    printf("\n");
    return 0;
}
