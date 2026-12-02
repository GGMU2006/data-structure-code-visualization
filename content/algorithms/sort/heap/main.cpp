#include <iostream>
using namespace std;
// @panel A kind=array label=数组 A bars=1 count=n
int A[105];

// @note 下沉：让 A[i] 在长度 len 的大根堆里逐层往下换，直到父结点不小于孩子
void siftDown(int i, int len) {
    while (2 * i + 1 < len) {
        int child = 2 * i + 1;
        // @kind compare
        // @focus A[child], A[child+1]
        // @note 左右孩子先比一次，child 指向较大的那个
        if (child + 1 < len && A[child + 1] > A[child]) {
            child++;
        }
        // @kind compare
        // @focus A[i], A[child]
        // @note 父结点已不小于较大孩子，堆性质满足，下沉结束
        if (A[i] >= A[child]) {
            break;
        }
        int temp = A[i];
        // @kind swap
        // @focus A[i], A[child]
        // @note 父结点比孩子小，交换后继续从 child 位置往下检查
        A[i] = A[child];
        A[child] = temp;
        i = child;
    }
}

int main() {
    int n;
    cin >> n;
    // @note 读入 n 个待排序的整数
    for (int i = 0; i < n; i++) {
        cin >> A[i];
    }
    // @note 数组可以看成一棵完全二叉树：A[i] 的孩子是 A[2i+1] 与 A[2i+2]，先自底向上建成大根堆
    for (int i = n / 2 - 1; i >= 0; i--) {
        siftDown(i, n);
    }
    // @note 每轮把堆顶（最大值）换到未排序区末尾，堆的规模减一后重新下沉堆顶
    for (int end = n - 1; end > 0; end--) {
        int temp = A[0];
        // @kind swap
        // @focus A[0], A[end]
        // @note A[0] 是当前最大值，换到 end 位置即归位
        A[0] = A[end];
        A[end] = temp;
        siftDown(0, end);
    }
    // @kind answer
    // @note 所有元素依次从堆顶取出，数组变成升序
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
