#include <iostream>
using namespace std;

struct BiTNode {
    int data;
    BiTNode *lchild;
    BiTNode *rchild;
};

// @panel root kind=tree label=二叉排序树
// @panel path kind=array label=查找路径 path count=pcnt
int path[20];
int pcnt = 0;
BiTNode *insert(BiTNode *p, int x) {
    if (p == nullptr) {
        BiTNode *node = new BiTNode;
        node->data = x;
        node->lchild = nullptr;
        node->rchild = nullptr;
        return node;
    }
    // @note 建树时同样按“小往左、大往右”的规则落位
    if (x < p->data) {
        p->lchild = insert(p->lchild, x);
    } else if (x > p->data) {
        p->rchild = insert(p->rchild, x);
    }
    return p;
}

/* 查找 key：一路比较，打印经过的每个结点 */
BiTNode *search(BiTNode *p, int key) {
    while (p != nullptr) {
        pcnt = pcnt + 1;
        // @kind write
        // @focus path[pcnt-1]
        // @note 把当前结点记入查找路径，再与 key 比较
        path[pcnt - 1] = p->data;
        cout << p->data << " ";
        // @kind compare
        // @focus key, p->data
        if (key == p->data) {
            // @note 相等，查找成功，返回当前结点
            return p;
        }
        // @note 目标更小就走左孩子，更大就走右孩子，每步只走一条路
        if (key < p->data) {
            p = p->lchild;
        } else {
            p = p->rchild;
        }
    }
    // @note 走到空指针，说明树中没有这个关键字
    return nullptr;
}

int main() {
    int n;
    cin >> n;
    BiTNode *root = nullptr;
    // @note 先按输入序列建一棵二叉排序树
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        root = insert(root, x);
    }
    int key;
    cin >> key;
    cout << "path: ";
    // @note 查找时依次比较的结点就是查找路径，长度不超过树高
    // @focus root, key
    BiTNode *pos = search(root, key);
    cout << endl;
    // @kind answer
    // @focus pos
    if (pos != nullptr) {
        cout << "found " << key << endl;
    } else {
        cout << "not found " << key << endl;
    }
    return 0;
}
