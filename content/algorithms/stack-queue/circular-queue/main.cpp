#include <iostream>
using namespace std;

#define MAXSIZE 8

// @panel q kind=stackQueue label=循环队列 q front=front rear=rear
int q[MAXSIZE];

int main() {
    int n;
    cin >> n;
    int front = 0;
    int rear = 0;
    // @note front 指向队头元素，rear 指向队尾的下一个空位，队空时两者相等
    // @note 循环队列牺牲一个空位来区分“满”和“空”：rear 的下一格是 front 表示队满
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        if ((rear + 1) % MAXSIZE == front) {
            cout << "queue full" << endl;
            return 0;
        }
        // @kind write
        // @focus q[rear], rear
        q[rear] = x;
        // @note 入队后 rear 后移，越过数组末尾就取模回到下标 0
        rear = (rear + 1) % MAXSIZE;
    }
    int k;
    cin >> k;
    // @note 出队：取走 q[front]，front 同样取模后移，元素不用挪动
    for (int i = 0; i < k; i++) {
        // @kind visit
        // @focus q[front], front
        cout << q[front] << " ";
        front = (front + 1) % MAXSIZE;
    }
    cout << endl;
    int m;
    cin >> m;
    // @note 再入队 m 个元素，rear 会绕过数组末尾回到前面，这就是“循环”
    for (int i = 0; i < m; i++) {
        int x;
        cin >> x;
        if ((rear + 1) % MAXSIZE == front) {
            cout << "queue full" << endl;
            return 0;
        }
        // @kind write
        // @focus q[rear], rear
        q[rear] = x;
        rear = (rear + 1) % MAXSIZE;
    }
    int cnt = (rear - front + MAXSIZE) % MAXSIZE;
    // @note 队列长度要用 (rear - front + MAXSIZE) % MAXSIZE，不能直接相减
    // @focus front, rear
    cout << "count = " << cnt << endl;
    // @note 从队头开始按序输出，下标每次都要对 MAXSIZE 取模
    for (int i = 0; i < cnt; i++) {
        // @kind visit
        // @focus front, i
        cout << q[(front + i) % MAXSIZE] << " ";
    }
    cout << endl;
    return 0;
}
