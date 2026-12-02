#include <iostream>
using namespace std;

typedef struct Node {
    int data;
    struct Node *next;
} Node;

// @panel H kind=hashChaining label=哈希表（拉链法） field=next
Node *H[7];
int p;

int main() {
    int n, q;
    cin >> n >> p >> q;
    // @note 每个桶先初始化成一条空链
    for (int i = 0; i < p; i++) {
        // @focus H[i], i
        H[i] = nullptr;
    }
    for (int i = 0; i < n; i++) {
        int key;
        cin >> key;
        int h = key % p;
        // @kind write
        // @focus H[h], h
        // @note 算出桶号 h，新结点用头插法挂到第 h 条链的链首
        Node *node = new Node;
        node->data = key;
        node->next = H[h];
        H[h] = node;
    }
    // @note 按桶号输出整张表：同一个桶里的结点就是一条链表
    for (int i = 0; i < p; i++) {
        cout << i << ":";
        for (Node *cur = H[i]; cur != nullptr; cur = cur->next) {
            // @kind visit
            // @focus cur->data
            cout << " " << cur->data;
        }
        cout << endl;
    }
    for (int t = 0; t < q; t++) {
        int key;
        cin >> key;
        int h = key % p;
        int cnt = 0;
        // @note 拉链法只在第 h 条链上找，链越短查找越快
        Node *cur = H[h];
        while (cur != nullptr) {
            // @kind compare
            // @focus cur->data, key
            cnt++;
            if (cur->data == key) break;
            cur = cur->next;
        }
        if (cur != nullptr) {
            // @kind answer
            cout << "search " << key << ": found, cmp = " << cnt << endl;
        } else {
            // @kind prune
            cout << "search " << key << ": not found, cmp = " << cnt << endl;
        }
    }
    return 0;
}
