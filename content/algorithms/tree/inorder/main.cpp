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
    // @note 读到 -1，说明当前子树为空，立即返回
    if (x == -1) {
        return nullptr;
    }
    // @note 先建根结点，再递归建左右子树
    BiTNode *p = new BiTNode;
    p->data = x;
    p->lchild = build();
    p->rchild = build();
    return p;
}

void inorder(BiTNode *p) {
    if (p == nullptr) {
        return;
    }
    // @note 中序第一步：先把左子树整棵走完
    // @focus p->lchild
    inorder(p->lchild);
    // @note 回到根结点时才访问它，此时左子树已全部访问完
    cnt = cnt + 1;
    // @kind visit
    // @focus seq[cnt-1]
    seq[cnt - 1] = p->data;
    cout << p->data << " ";
    // @note 最后遍历右子树
    // @focus p->rchild
    inorder(p->rchild);
}

int main() {
    // @note 按先序序列（-1 表示空）建树
    // @focus root
    BiTNode *root = build();
    cout << "inorder: ";
    // @note 中序遍历：左 -> 根 -> 右，二叉排序树的中序序列一定有序
    inorder(root);
    cout << endl;
    return 0;
}
