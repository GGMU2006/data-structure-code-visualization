#include <iostream>
using namespace std;

#define MAXSIZE 12

// @panel A kind=array label=顺序表 L count=n
int A[MAXSIZE];

int main() {
    int n;
    cin >> n;
    // @note 顺序表用一段连续空间存放 n 个元素：逻辑上相邻，物理上也相邻
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cin >> A[i];
    }
    int sum = 0;
    // @note 从下标 0 开始依次访问，A[i] 的地址 = 首地址 + i * sizeof(int)
    for (int i = 0; i < n; i++) {
        // @kind visit
        // @note 取出第 i 个元素累加到 sum，并按存储顺序输出
        // @focus A[i], i
        sum = sum + A[i];
        cout << A[i] << " ";
    }
    cout << endl;
    // @note 随机访问 A[i] 只需一次地址计算，是 O(1)；整表遍历是 O(n)
    // @kind answer
    // @focus sum
    cout << "sum = " << sum << endl;
    return 0;
}
