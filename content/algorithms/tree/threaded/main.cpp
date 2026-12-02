#include <iostream>
using namespace std;

struct BiTNode {
    int data;
    BiTNode *lchild;
    BiTNode *rchild;
    bool ltag; /* false 表示孩子，true 表示前驱线索 */
    bool rtag; /* false 表示孩子，true 表示后继线索 */
};

// @panel root kind=tree label=中序线索二叉树
// @panel seq kind=array label=中序序列 seq count=cnt
int seq[20];
int cnt = 0;
BiTNode *pre = nullptr;

/* 按先序序列建树：-1 表示空子树；线索标记先全部置 false */
BiTNode *build() {
    int x = -1;
    cin >> x;
    // @note 读到 -1 表示空子树，返回 nullptr
    if (x == -1) {
        return nullptr;
    }
    BiTNode *p = new BiTNode;
    p->data = x;
    p->ltag = false;
    p->rtag = false;
    p->lchild = build();
    p->rchild = build();
    return p;
}

/* 中序线索化：在遍历过程中把空指针改成线索 */
void inThread(BiTNode *p) {
    if (p == nullptr) {
        return;
    }
    // @note 先线索化左子树
    inThread(p->lchild);
    if (p->lchild == nullptr) {
        // @note 左孩子为空：把它改成指向中序前驱的线索，ltag 置 true
        // @kind write
        // @focus p->lchild, pre
        p->lchild = pre;
        p->ltag = true;
    }
    if (pre != nullptr && pre->rchild == nullptr) {
        // @note 前驱的右孩子为空：把它改成指向当前结点 p 的后继线索
        // @kind write
        // @focus pre->rchild
        pre->rchild = p;
        pre->rtag = true;
    }
    pre = p;
    // @note 最后线索化右子树
    inThread(p->rchild);
}

/* 中序下的第一个结点：一路向左走到没有左孩子为止 */
BiTNode *firstNode(BiTNode *p) {
    while (p != nullptr && !p->ltag) {
        p = p->lchild;
    }
    return p;
}

/* 中序后继：有右孩子就找右子树最左结点，否则顺着右线索走 */
BiTNode *nextNode(BiTNode *p) {
    if (p->rtag) {
        return p->rchild;
    }
    return firstNode(p->rchild);
}

int main() {
    // @note 先建一棵普通的二叉树，此时 ltag/rtag 全为 false
    // @focus root
    BiTNode *root = build();
    // @note 用全局 pre 记录中序前驱，边遍历边穿线索
    inThread(root);
    cout << "threaded inorder: ";
    // @note 线索化之后不用递归也不用栈，顺着后继线索就能走完中序
    BiTNode *p = firstNode(root);
    while (p != nullptr) {
        cnt = cnt + 1;
        // @kind visit
        // @focus seq[cnt-1]
        seq[cnt - 1] = p->data;
        cout << p->data << " ";
        p = nextNode(p);
    }
    cout << endl;
    return 0;
}
