#include <iostream>
using namespace std;

struct LNode {
    int data;
    LNode *next;
};

// @panel head kind=list label=单链表 L field=next

int main() {
    int n;
    cin >> n;
    // @note 先尾插建好带头结点的单链表
    LNode *head = new LNode;
    head->data = 0;
    head->next = nullptr;
    LNode *tail = head;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        LNode *node = new LNode;
        node->data = x;
        node->next = nullptr;
        // @focus tail->next, node
        tail->next = node;
        tail = node;
    }
    int pos;
    cin >> pos;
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
    // @note 被删的值先存下来，再把结点还给系统（delete）
    int del = q->data;
    delete q;
    // @kind write
    // @focus del
    cout << "deleted " << del << endl;
    // @note 输出删除后的链表，表头到表尾的 next 链已经跳过 q
    for (LNode *p = head->next; p != nullptr; p = p->next) {
        // @kind visit
        // @focus p->data
        cout << p->data << " ";
    }
    cout << endl;
    return 0;
}
