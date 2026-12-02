#include <iostream>
using namespace std;

#define MAXSIZE 12

// @panel A kind=array label=顺序表 L count=n
int A[MAXSIZE];

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cin >> A[i];
    }
    int key;
    cin >> key;
    int idx = 0;
    // @note 从表头往后逐个比较，第一次相等就说明查找成功
    for (int i = 0; i < n; i++) {
        // @kind compare
        // @focus A[i], key, i
        if (A[i] == key) {
            // @note 位序从 1 开始，所以返回 i+1；找到后立即跳出循环
            idx = i + 1;
            break;
        }
    }
    // @note 顺序查找平均比较 (n+1)/2 次，时间 O(n)
    if (idx == 0) {
        // @note idx 仍是 0，说明已经查遍全表也没有找到
        // @kind answer
        cout << "not found" << endl;
    } else {
        // @kind answer
        // @focus idx
        // @note 输出 key 所在的位序
        cout << idx << endl;
    }
    return 0;
}
