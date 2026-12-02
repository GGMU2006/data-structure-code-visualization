#include <iostream>
using namespace std;

// @panel A kind=array label=顺序表（0号为哨兵） count=total
int A[12];
// 有效区间是 A[0..n]：A[0] 存哨兵，A[1..n] 存数据，total 记录这段长度
int total;

int main() {
    int n;
    cin >> n;
    total = n + 1;
    for (int i = 1; i <= n; i++) {
        // @focus A[i], i
        cin >> A[i];
    }
    int key;
    cin >> key;
    // @note 把 key 存进 A[0] 当哨兵，循环里就不用再判断下标越界
    // @focus A[0], key
    A[0] = key;
    // @note 从表尾开始往前扫描，i 指着当前正在比较的元素
    int i = n;
    int cmp = 0;
    // @note 从表尾往前逐个比较，直到碰上等于 key 的位置
    while (A[i] != key) {
        // @kind compare
        // @focus A[i], i
        cmp++;
        i--;
    }
    cmp++;
    // @note i 停在 0，说明只和哨兵相等：整个表里都没有 key
    if (i == 0) {
        // @kind prune
        cout << "pos = 0" << endl;
    } else {
        // @kind answer
        cout << "pos = " << i << endl;
    }
    cout << "cmp = " << cmp << endl;
    return 0;
}
