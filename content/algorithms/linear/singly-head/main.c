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
    // @note 带头结点：head 不存数据，head->next 才是第一个数据结点
    // @focus head, head->next
    LNode *head = (LNode *)malloc(sizeof(LNode));
    head->data = 0;
    head->next = NULL;
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        // @note 每读入一个数就申请一个新结点
        LNode *node = (LNode *)malloc(sizeof(LNode));
        node->data = x;
        // @kind write
        // @focus node->next, head->next, node
        // @note 头插两步：node 先指向原首结点，再让 head 指向 node
        node->next = head->next;
        head->next = node;
    }
    // @note 头插法建表，输出顺序与输入顺序正好相反（后进先出）
    for (LNode *p = head->next; p != NULL; p = p->next) {
        // @kind visit
        // @focus p->data, p
        printf("%d ", p->data);
    }
    printf("\n");
    return 0;
}
