#include <iostream>
using namespace std;

struct BiTNode {
    int data;
    BiTNode *lchild;
    BiTNode *rchild;
};

// @panel root kind=tree label=二叉树
// @panel seq kind=array label=访问序列 seq count=cnt
int seq[20];
int cnt = 0;

/* 按先序序列建树：-1 表示空子树 */
BiTNode *build() {
    int x = -1;
    cin >> x;
    // @note 读到 -1 表示空子树，直接返回 nullptr
    if (x == -1) {
        return nullptr;
    }
    // @note 根结点先建好，左右子树交给递归
    BiTNode *p = new BiTNode;
    p->data = x;
    p->lchild = build();
    p->rchild = build();
    return p;
}

void postorder(BiTNode *p) {
    if (p == nullptr) {
        return;
    }
    // @note 后序第一步：先遍历左子树
    // @focus p->lchild
    postorder(p->lchild);
    // @note 第二步：再遍历右子树
    // @focus p->rchild
    postorder(p->rchild);
    // @note 第三步：左右子树都处理完，最后才访问根结点
    cnt = cnt + 1;
    // @kind visit
    // @focus seq[cnt-1]
    seq[cnt - 1] = p->data;
    cout << p->data << " ";
}

int main() {
    // @note 用先序序列（-1 表示空）建立二叉树
    // @focus root
    BiTNode *root = build();
    cout << "postorder: ";
    // @note 后序遍历：左 -> 右 -> 根，根总是最后被访问
    postorder(root);
    cout << endl;
    return 0;
}
