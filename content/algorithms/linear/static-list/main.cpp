#include <iostream>
using namespace std;

#define MAXSIZE 12

// @panel values kind=array label=数据域 values count=n
// @panel nxt kind=array label=游标 nxt count=n
// @panel cursor kind=vars label=游标变量 names=head,pre,p
int values[MAXSIZE];
int nxt[MAXSIZE];

int main() {
    int n;
    cin >> n;
    // @note 静态链表用两个数组模拟链表：values 存值，nxt 存下一个元素的下标
    for (int i = 0; i < n; i++) {
        cin >> values[i];
        // @note 采用头插：第 i 个元素的游标指向上一个元素的下标
        nxt[i] = i - 1;
    }
    // @note 最后一个读入的元素成为逻辑表头，游标 -1 表示链表结束
    int head = n - 1;
    // @note 沿游标跳着访问：物理上下标递减，逻辑上就是链表顺序
    for (int p = head; p != -1; p = nxt[p]) {
        // @kind visit
        // @focus values[p], nxt[p], p
        cout << values[p] << " ";
    }
    cout << endl;
    int pos;
    cin >> pos;
    int pre = -1;
    int p = head;
    // @note 从头游标走 pos-1 步，pre 是 p 的前驱下标
    for (int k = 1; k < pos; k++) {
        pre = p;
        p = nxt[p];
    }
    // @kind write
    // @focus nxt[pre], nxt[p]
    // @note 静态链表删除只需要改一个游标，元素本身不用移动
    if (pre == -1) {
        head = nxt[p];
    } else {
        nxt[pre] = nxt[p];
    }
    // @kind write
    // @focus values[p]
    cout << "deleted " << values[p] << endl;
    // @note 被删元素的数据还留在原格子里，但已经不在游标链上
    for (int q = head; q != -1; q = nxt[q]) {
        // @kind visit
        // @focus values[q], nxt[q]
        cout << values[q] << " ";
    }
    cout << endl;
    return 0;
}
