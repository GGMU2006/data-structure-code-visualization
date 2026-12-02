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
    // @note 先建好带头结点的单链表：head 不动，tail 始终指向表尾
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
        // @note 尾插：接到 tail 之后，再让 tail 前移
        tail->next = node;
        tail = node;
    }
    int pos, x;
    cin >> pos >> x;
    // @note 位置合法范围是 1..n+1，越界直接提示，避免走出链表
    if (pos < 1 || pos > n + 1) {
        cout << "pos out of range" << endl;
        return 0;
    }
    LNode *pre = head;
    // @note 从 head 走 pos-1 步，pre 停在插入位置的前驱上
    for (int k = 1; k < pos; k++) {
        // @kind visit
        // @focus pre, pre->data
        pre = pre->next;
    }
    LNode *node = new LNode;
    node->data = x;
    // @kind write
    // @focus node->next, pre->next, pre
    // @note 顺序不能反：先让 node 接上后继，再改前驱的 next
    node->next = pre->next;
    pre->next = node;
    // @note 输出插入后的链表
    for (LNode *p = head->next; p != nullptr; p = p->next) {
        // @kind visit
        // @focus p->data
        cout << p->data << " ";
    }
    cout << endl;
    return 0;
}
