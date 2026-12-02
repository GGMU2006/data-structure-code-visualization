#include <iostream>
using namespace std;

#define MAXSIZE 12

// @panel A kind=array label=顺序表 L count=n
int A[MAXSIZE];

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        cin >> A[i];
    }
    int pos;
    cin >> pos;
    // @note 删除位置 pos 是 1 基，被删元素正是 A[pos-1]，先把它保存下来
    int del = A[pos - 1];
    // @note 从被删元素的下一位置开始，每个元素前移一位，覆盖掉空位
    for (int i = pos; i < n; i++) {
        // @kind write
        // @focus A[i-1], A[i]
        A[i - 1] = A[i];
    }
    n = n - 1;
    // @note 表长减一；删除平均移动 (n-1)/2 个元素，时间 O(n)
    // @focus del
    cout << "deleted " << del << endl;
    // @note 输出删除后的顺序表，表尾那一格已经不在逻辑长度内
    for (int i = 0; i < n; i++) {
        // @kind visit
        // @focus A[i], i
        cout << A[i] << " ";
    }
    cout << endl;
    return 0;
}
