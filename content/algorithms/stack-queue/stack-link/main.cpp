#include <iostream>
using namespace std;

struct SNode {
    int data;
    SNode *next;
};

// @panel top kind=list label=链栈 field=next

int main() {
    int n;
    cin >> n;
    SNode *top = nullptr;
    // @note 链栈的栈顶就是单链表的表头：入栈 = 头插，出栈 = 删首结点
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        // @focus node
        SNode *node = new SNode;
        node->data = x;
        // @kind write
        // @focus node->next, top, node
        // @note 新结点先指向原栈顶，再让 top 指向它
        node->next = top;
        top = node;
    }
    // @note 出栈：读出栈顶元素，top 后移，再把原结点 delete 掉
    // @focus top
    while (top != nullptr) {
        SNode *p = top;
        // @kind visit
        // @focus p->data, p
        cout << p->data << " ";
        top = top->next;
        delete p;
    }
    cout << endl;
    // @note 链栈不会栈满，入栈出栈都是 O(1)，代价是每个结点多一个指针
    return 0;
}
