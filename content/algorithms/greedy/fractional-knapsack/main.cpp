#include <iostream>
#include <cstdio>
using namespace std;
// @panel w kind=array label=物品重量 bars=1 count=n
int w[10];
int v[10];
double take[10];
int n;

int main() {
    int cap;
    cin >> n >> cap;
    // @note 读入每件物品的重量 w[i] 与总价值 v[i]
    for (int i = 0; i < n; i++) {
        cin >> w[i] >> v[i];
        take[i] = 0;
    }
    // @note 贪心排序键：单位重量价值 v/w 从大到小（交叉相乘避免浮点误差）
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            // @kind compare
            // @focus w[j], w[j+1]
            if (v[j] * w[j + 1] < v[j + 1] * w[j]) {
                int tw = w[j];
                int tv = v[j];
                // @kind swap
                // @note v[j]/w[j] 更小：交换两件物品，让高性价比的排在前面
                w[j] = w[j + 1];
                v[j] = v[j + 1];
                w[j + 1] = tw;
                v[j + 1] = tv;
            }
        }
    }
    double total = 0;
    double remain = cap;
    // @note 贪心选择顺序：从性价比最高的物品开始，能整件拿就整件拿
    for (int i = 0; i < n; i++) {
        // @kind compare
        // @focus w[i], remain
        if (remain >= w[i]) {
            take[i] = w[i];
            total = total + v[i];
            remain = remain - w[i];
            // @kind select
            // @note 剩余容量足够：整件装入，该物品贡献全部价值
        } else {
            // @kind write
            // @focus w[i], take[i]
            // @note 装不下整件：按剩余容量比例装入，价值按比例折算
            take[i] = remain;
            total = total + v[i] * remain / w[i];
            remain = 0;
        }
    }
    // @note 输出背包中物品的总价值，保留两位小数
    printf("%.2f\n", total);
    return 0;
}
