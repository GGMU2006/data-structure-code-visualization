#include <stdio.h>
#include <stdlib.h>

typedef struct SNode {
    int data;
    struct SNode *next;
} SNode;

// @panel top kind=list label=链栈 field=next

int main() {
    int n;
    scanf("%d", &n);
    SNode *top = NULL;
    // @note 链栈的栈顶就是单链表的表头：入栈 = 头插，出栈 = 删首结点
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        // @focus node
        SNode *node = (SNode *)malloc(sizeof(SNode));
        node->data = x;
        // @kind write
        // @focus node->next, top, node
        // @note 新结点先指向原栈顶，再让 top 指向它
        node->next = top;
        top = node;
    }
    // @note 出栈：读出栈顶元素，top 后移，再把原结点 free 掉
    // @focus top
    while (top != NULL) {
        SNode *p = top;
        // @kind visit
        // @focus p->data, p
        printf("%d ", p->data);
        top = top->next;
        free(p);
    }
    printf("\n");
    // @note 链栈不会栈满，入栈出栈都是 O(1)，代价是每个结点多一个指针
    return 0;
}
