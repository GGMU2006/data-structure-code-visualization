#include <iostream>
using namespace std;

#define MAXSIZE 8

// @panel dq kind=stackQueue label=双端队列 dq front=front rear=rear
int dq[MAXSIZE];

int main() {
    int n;
    cin >> n;
    int front = 4;
    int rear = 3;
    // @note 用闭区间 [front, rear] 表示队内元素，rear = front-1 时队列为空
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        if (i % 2 == 0) {
            front = front - 1;
            // @kind write
            // @focus dq[front], front
            // @note 从队头插入：front 先减一，再把 x 写进去
            dq[front] = x;
        } else {
            rear = rear + 1;
            // @kind write
            // @focus dq[rear], rear
            // @note 从队尾插入：rear 先加一，再把 x 写进去
            dq[rear] = x;
        }
    }
    // @note 先从队头连续出队两个元素
    for (int i = 0; i < 2; i++) {
        // @kind visit
        // @focus dq[front], front
        cout << dq[front] << " ";
        front = front + 1;
    }
    // @note 再从队尾连续出队两个元素，双端队列两端出队都是 O(1)
    for (int i = 0; i < 2; i++) {
        // @kind visit
        // @focus dq[rear], rear
        cout << dq[rear] << " ";
        rear = rear - 1;
    }
    cout << endl;
    // @note 输出队内剩余元素：从 front 到 rear 就是当前的逻辑顺序
    for (int i = front; i <= rear; i++) {
        // @focus dq[i], i
        cout << dq[i] << " ";
    }
    cout << endl;
    return 0;
}
