#include <iostream>
using namespace std;

struct BiTNode {
    int data;
    BiTNode *lchild;
    BiTNode *rchild;
};

// @panel root kind=tree label=二叉排序树
BiTNode *insert(BiTNode *p, int x) {
    if (p == nullptr) {
        BiTNode *node = new BiTNode;
        node->data = x;
        node->lchild = nullptr;
        node->rchild = nullptr;
        return node;
    }
    // @note 建树规则：小的放左边，大的放右边
    if (x < p->data) {
        p->lchild = insert(p->lchild, x);
    } else if (x > p->data) {
        p->rchild = insert(p->rchild, x);
    }
    return p;
}

/* 删除 key，返回删除后的子树根 */
BiTNode *del(BiTNode *p, int key) {
    if (p == nullptr) {
        return nullptr;
    }
    // @kind compare
    // @focus key, p->data
    if (key < p->data) {
        // @note 目标在左子树，删完把新的左孩子接回来
        p->lchild = del(p->lchild, key);
    } else if (key > p->data) {
        // @note 目标在右子树，删完把新的右孩子接回来
        p->rchild = del(p->rchild, key);
    } else {
        // @note 情况一：没有左孩子，直接用右孩子顶替自己
        if (p->lchild == nullptr) {
            // @kind write
            // @focus p->rchild
            return p->rchild;
        }
        // @note 情况二：没有右孩子，直接用左孩子顶替自己
        if (p->rchild == nullptr) {
            return p->lchild;
        }
        // @note 情况三：左右孩子都有，用右子树的最小结点（中序后继）替换
        BiTNode *q = p->rchild;
        while (q->lchild != nullptr) {
            q = q->lchild;
        }
        // @kind write
        // @focus q->data
        p->data = q->data;
        // @note 再到右子树中把那个后继结点删掉，它一定没有左孩子
        p->rchild = del(p->rchild, q->data);
    }
    return p;
}

void inorder(BiTNode *p) {
    if (p == nullptr) {
        return;
    }
    inorder(p->lchild);
    cout << p->data << " ";
    inorder(p->rchild);
}

int main() {
    int n;
    cin >> n;
    BiTNode *root = nullptr;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        root = insert(root, x);
    }
    int key;
    cin >> key;
    cout << "inorder before: ";
    // @note 删除前的中序序列是有序的
    inorder(root);
    cout << endl;
    // @note 删除后仍要保持二叉排序树的有序性
    // @focus root
    root = del(root, key);
    cout << "inorder after: ";
    inorder(root);
    cout << endl;
    return 0;
}
