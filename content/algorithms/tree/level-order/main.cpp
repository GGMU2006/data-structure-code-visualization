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
    // @note 读到 -1 表示空子树，返回 nullptr
    if (x == -1) {
        return nullptr;
    }
    // @note 建立根结点，再递归建左右子树
    BiTNode *p = new BiTNode;
    p->data = x;
    p->lchild = build();
    p->rchild = build();
    return p;
}

void levelOrder(BiTNode *root) {
    BiTNode *q[20];
    int front = 0;
    int rear = 0;
    // @note 根结点先入队，队列里存放的是“待访问”的结点指针
    // @focus q[rear]
    q[rear] = root;
    rear = rear + 1;
    // @note 队列不空就出队一个结点，并把它非空的左右孩子依次入队
    while (front < rear) {
        BiTNode *p = q[front];
        front = front + 1;
        cnt = cnt + 1;
        // @kind visit
        // @focus seq[cnt-1]
        seq[cnt - 1] = p->data;
        cout << p->data << " ";
        if (p->lchild != nullptr) {
            // @note 左孩子入队，下一层会先访问到它
            q[rear] = p->lchild;
            rear = rear + 1;
        }
        if (p->rchild != nullptr) {
            // @note 右孩子入队，排在左孩子后面，保证同层从左到右
            q[rear] = p->rchild;
            rear = rear + 1;
        }
    }
}

int main() {
    // @note 先序建树，-1 表示空子树
    // @focus root
    BiTNode *root = build();
    cout << "level order: ";
    // @note 层序遍历借助队列，按层从外到内、同层从左到右访问
    levelOrder(root);
    cout << endl;
    return 0;
}
