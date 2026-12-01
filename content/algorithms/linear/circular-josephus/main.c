#include <stdio.h>
#include <stdlib.h>

typedef struct LNode {
    int data;
    struct LNode *next;
} LNode;

// @panel first kind=list label=循环链表 field=next

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    // @note 约瑟夫环用不带头结点的循环单链表：表尾的 next 指回第一个结点
    LNode *first = (LNode *)malloc(sizeof(LNode));
    first->data = 1;
    first->next = first;
    LNode *tail = first;
    for (int i = 2; i <= n; i++) {
        LNode *node = (LNode *)malloc(sizeof(LNode));
        node->data = i;
        // @kind write
        // @focus node->next, first, tail->next
        // @note 新结点先指回表头形成环，再挂到表尾之后
        node->next = first;
        tail->next = node;
        tail = node;
    }
    // @note pre 始终停在「报数起点」的前一个结点，方便摘链
    LNode *pre = tail;
    for (int rest = n; rest > 0; rest--) {
        if (rest == 1) {
            // @note 只剩一个结点时它必然出列，环中只剩自环
            // @focus pre->next
            printf("%d ", pre->next->data);
            break;
        }
        // @note 从 pre 的下一个结点开始数 m 个人，pre 停在出列者的前驱
        for (int k = 1; k < m; k++) {
            // @kind visit
            // @focus pre, pre->data
            pre = pre->next;
        }
        LNode *out = pre->next;
        // @kind select
        // @focus out->data, pre->next
        // @note 报数到 m 的人出列，前驱直接指向它的后继，环少一个结点
        pre->next = out->next;
        printf("%d ", out->data);
        free(out);
    }
    printf("\n");
    return 0;
}
