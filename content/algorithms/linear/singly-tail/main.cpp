#include <iostream>
using namespace std;

struct ListNode {
    int data;
    ListNode *next;
};

// @panel head kind=list label=单链表 field=next

int main() {
    int n;
    cin >> n;
    // @note 头结点不存数据；tail 一开始指向头结点，保证 O(1) 尾插
    // @focus head, tail
    ListNode *head = new ListNode;
    head->data = 0;
    head->next = nullptr;
    ListNode *tail = head;
    for (int i = 0; i < n; i++) {
        int value;
        cin >> value;
        // @note 为新数据申请一个结点
        ListNode *node = new ListNode;
        node->data = value;
        // @focus node
        node->next = nullptr;
        // @kind write
        // @focus tail->next, tail, node
        // @note 把 node 接到 tail 之后，再让 tail 前移
        tail->next = node;
        tail = node;
    }
    // @note 从头结点之后开始遍历，输出全部数据
    for (ListNode *p = head->next; p != nullptr; p = p->next) {
        // @kind visit
        // @focus p->data
        cout << p->data << " ";
    }
    cout << endl;
    return 0;
}
