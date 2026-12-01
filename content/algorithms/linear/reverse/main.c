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
    // @note 先尾插建表，得到 10 20 30 ... 这样的输入顺序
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
    // @note 就地反转：pre 指向已反转部分的表头，p 是当前待处理结点
    LNode *pre = NULL;
    LNode *p = head->next;
    // @note 先把头结点与数据结点断开，反转结束后再挂上新表头
    head->next = NULL;
    while (p != NULL) {
        // @note 先记住 p 的后继 r，否则改完 p->next 就断了
        LNode *r = p->next;
        // @kind write
        // @focus p->next, pre, p
        // @note 把 p 插到 pre 之前：p->next = pre，随后 pre、p 各前移一步
        p->next = pre;
        pre = p;
        p = r;
    }
    // @kind write
    // @focus head->next, pre
    // @note 循环结束时 pre 就是新表头，接回 head 之后
    head->next = pre;
    // @note 输出反转后的链表，顺序与输入相反，且没有申请任何新结点
    for (LNode *q = head->next; q != NULL; q = q->next) {
        // @kind visit
        // @focus q->data
        printf("%d ", q->data);
    }
    printf("\n");
    return 0;
}
