#include <stdio.h>
#include <stdlib.h>

typedef struct ListNode {
    int data;
    struct ListNode *next;
} ListNode;

// @panel head kind=list label=单链表 field=next

int main() {
    int n;
    scanf("%d", &n);
    // @note 头结点不存数据；tail 一开始指向头结点，保证 O(1) 尾插
    // @focus head, tail
    ListNode *head = (ListNode *)malloc(sizeof(ListNode));
    head->data = 0;
    head->next = NULL;
    ListNode *tail = head;
    for (int i = 0; i < n; i++) {
        int value;
        scanf("%d", &value);
        // @note 为新数据申请一个结点
        ListNode *node = (ListNode *)malloc(sizeof(ListNode));
        node->data = value;
        // @focus node
        node->next = NULL;
        // @kind write
        // @focus tail->next, tail, node
        // @note 把 node 接到 tail 之后，再让 tail 前移
        tail->next = node;
        tail = node;
    }
    // @note 从头结点之后开始遍历，输出全部数据
    for (ListNode *p = head->next; p != NULL; p = p->next) {
        // @kind visit
        // @focus p->data
        printf("%d ", p->data);
    }
    printf("\n");
    return 0;
}
