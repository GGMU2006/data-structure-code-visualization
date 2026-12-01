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
    // @note 先尾插建好带头结点的单链表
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
        tail->next = node;
        tail = node;
    }
    int pos;
    scanf("%d", &pos);
    LNode *pre = head;
    // @note 走 pos-1 步，pre 停在待删结点的前驱上
    for (int k = 1; k < pos; k++) {
        // @kind visit
        // @focus pre, pre->data
        pre = pre->next;
    }
    LNode *q = pre->next;
    // @note 摘链：让前驱直接指向 q 的后继，q 就脱离了链表
    // @kind write
    // @focus pre->next, q->next, q
    pre->next = q->next;
    // @note 被删的值先存下来，再把结点还给系统（free）
    int del = q->data;
    free(q);
    // @kind write
    // @focus del
    printf("deleted %d\n", del);
    // @note 输出删除后的链表，表头到表尾的 next 链已经跳过 q
    for (LNode *p = head->next; p != NULL; p = p->next) {
        // @kind visit
        // @focus p->data
        printf("%d ", p->data);
    }
    printf("\n");
    return 0;
}
