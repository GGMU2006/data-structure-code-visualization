#include <iostream>
using namespace std;

struct DNode {
    int data;
    DNode *prev;
    DNode *next;
};

// @panel head kind=list label=双链表 L field=next prev=prev

int main() {
    int n;
    cin >> n;
    // @note 双链表每个结点多一个 prev 指针，可以双向游走
    DNode *head = new DNode;
    head->data = 0;
    head->prev = nullptr;
    head->next = nullptr;
    DNode *tail = head;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        DNode *node = new DNode;
        node->data = x;
        node->next = nullptr;
        // @note 尾插要同时维护两个方向：node->prev 与 tail->next
        node->prev = tail;
        tail->next = node;
        tail = node;
    }
    int pos, x;
    cin >> pos >> x;
    DNode *pre = head;
    // @note 从头结点走 pos-1 步，找到插入位置的前驱
    for (int k = 1; k < pos; k++) {
        // @focus pre
        pre = pre->next;
    }
    DNode *node = new DNode;
    node->data = x;
    // @kind write
    // @focus node->prev, node->next, pre->next
    // @note 接入新结点：先认下前驱与后继，再让两边反过来指向它
    node->prev = pre;
    node->next = pre->next;
    if (pre->next != nullptr) {
        // @focus pre->next->prev, node
        pre->next->prev = node;
    }
    pre->next = node;
    // @note 输出插入后的双链表（沿 next 方向）
    for (DNode *p = head->next; p != nullptr; p = p->next) {
        // @kind visit
        // @focus p->data
        cout << p->data << " ";
    }
    cout << endl;
    int dpos;
    cin >> dpos;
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
    if (q->next != nullptr) {
        q->next->prev = pre;
    }
    int del = q->data;
    delete q;
    // @kind write
    // @focus del
    cout << "deleted " << del << endl;
    for (DNode *p = head->next; p != nullptr; p = p->next) {
        // @kind visit
        // @focus p->data
        cout << p->data << " ";
    }
    cout << endl;
    return 0;
}
