#include <stdio.h>
#include <stdlib.h>

typedef struct QNode {
    int data;
    struct QNode *next;
} QNode;

// @panel front kind=list label=链队列 field=next

int main() {
    int n;
    scanf("%d", &n);
    // @note 链队列带一个头结点：front 指向头结点，rear 指向队尾结点
    QNode *front = (QNode *)malloc(sizeof(QNode));
    front->data = 0;
    front->next = NULL;
    QNode *rear = front;
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        QNode *node = (QNode *)malloc(sizeof(QNode));
        node->data = x;
        node->next = NULL;
        // @kind write
        // @focus rear->next, node
        // @note 入队：接到 rear 之后，再让 rear 指向新结点（尾插）
        rear->next = node;
        rear = node;
    }
    // @note 出队：摘掉头结点之后的第一个结点，因此是先进先出
    while (front->next != NULL) {
        QNode *p = front->next;
        // @kind visit
        // @focus p->data, front->next
        printf("%d ", p->data);
        front->next = p->next;
        if (rear == p) {
            // @note 出队的是最后一个结点，rear 要重新指回头结点
            // @focus rear
            rear = front;
        }
        free(p);
    }
    printf("\n");
    // @note 入队出队都是 O(1)，且不会假溢出，代价是每个结点多一个指针
    return 0;
}
