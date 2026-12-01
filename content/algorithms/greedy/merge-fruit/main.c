#include <stdio.h>

// @panel fruit kind=array label=每堆果子重量 bars=1 count=size
int fruit[12];
int n;
int size;

int main() {
    scanf("%d", &n);
    // @note 读入 n 堆果子的重量
    for (int i = 0; i < n; i++) {
        scanf("%d", &fruit[i]);
    }
    size = n;
    // @note 先把所有果子按重量升序排好，后面用有序数组模拟优先队列
    for (int i = 1; i < n; i++) {
        int key = fruit[i];
        int j = i - 1;
        while (j >= 0 && fruit[j] > key) {
            // @kind compare
            // @focus fruit[j], fruit[j+1]
            fruit[j + 1] = fruit[j];
            j = j - 1;
        }
        fruit[j + 1] = key;
    }
    int total = 0;
    // @note 贪心：每一轮都合并当前最小的两堆，代价最小
    while (size > 1) {
        // @focus fruit[0], fruit[1]
        int sum = fruit[0] + fruit[1];
        total = total + sum;
        // @kind select
        // @focus fruit[0], fruit[1]
        // @note 取出最小的两堆 fruit[0]、fruit[1]，合并后的新堆重量为 sum
        for (int i = 0; i < size - 2; i++) {
            fruit[i] = fruit[i + 2];
        }
        size = size - 2;
        int pos = size;
        while (pos > 0 && fruit[pos - 1] > sum) {
            fruit[pos] = fruit[pos - 1];
            pos = pos - 1;
        }
        fruit[pos] = sum;
        size = size + 1;
        // @kind write
        // @note 新堆插回有序序列，数组始终有序，下一轮继续取最小的两堆
    }
    // @note 总代价等于每次合并代价之和
    printf("%d\n", total);
    return 0;
}
