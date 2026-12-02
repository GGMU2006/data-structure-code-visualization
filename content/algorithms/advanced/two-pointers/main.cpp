#include <iostream>
using namespace std;
// @panel a kind=array label=排序后的数组 bars=1 count=n
int a[20];
int n;

int main() {
    cin >> n;
    // @note 读入 n 个整数
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }
    // @note 先升序排序，三数之和才能用双指针夹逼
    for (int i = 1; i < n; i++) {
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            // @kind compare
            // @focus a[j], a[j+1]
            a[j + 1] = a[j];
            j = j - 1;
        }
        a[j + 1] = key;
    }
    // @note 固定第一个数 a[i]，在它右边的区间里用 l、r 双指针找另外两个数
    for (int i = 0; i < n - 2; i++) {
        if (i > 0 && a[i] == a[i - 1]) {
            // @kind prune
            // @focus a[i]
            // @note 第一个数与上一轮相同，跳过以免输出重复三元组
            continue;
        }
        int l = i + 1;
        int r = n - 1;
        while (l < r) {
            int sum = a[i] + a[l] + a[r];
            // @kind compare
            // @focus a[i], a[l], a[r]
            if (sum == 0) {
                // @kind answer
                // @focus a[l], a[r]
                // @note 三数之和为 0：输出一组解，然后跳过左右重复元素
                cout << a[i] << " " << a[l] << " " << a[r] << endl;
                while (l < r && a[l] == a[l + 1]) {
                    l = l + 1;
                }
                while (l < r && a[r] == a[r - 1]) {
                    r = r - 1;
                }
                l = l + 1;
                r = r - 1;
            } else if (sum < 0) {
                // @note 和太小：左指针右移，让和变大
                l = l + 1;
            } else {
                // @note 和太大：右指针左移，让和变小
                r = r - 1;
            }
        }
    }
    return 0;
}
