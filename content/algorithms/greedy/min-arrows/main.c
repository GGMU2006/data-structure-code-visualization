#include <stdio.h>

typedef struct Balloon {
    int l;
    int r;
} Balloon;

// @panel seg kind=interval start=l end=r selected=burst
Balloon seg[10];
int burst[10];
int arrowPos[10];
int n;

int main() {
    scanf("%d", &n);
    // @note 读入 n 个气球的水平区间 [l, r]
    for (int i = 0; i < n; i++) {
        scanf("%d %d", &seg[i].l, &seg[i].r);
        burst[i] = 0;
    }
    // @note 贪心第一步：按右端点 r 升序排序，箭尽量射在靠左的右端点上
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            // @kind compare
            // @focus seg[j], seg[j+1]
            if (seg[j].r > seg[j + 1].r) {
                int tl = seg[j].l;
                int tr = seg[j].r;
                // @kind swap
                // @note 右端点逆序：交换两个气球，排序键仍是 r
                seg[j].l = seg[j + 1].l;
                seg[j].r = seg[j + 1].r;
                seg[j + 1].l = tl;
                seg[j + 1].r = tr;
            }
        }
    }
    int arrows = 0;
    // @note 贪心第二步：找到第一个没被射爆的气球，把箭射在它的右端点
    for (int i = 0; i < n; i++) {
        if (burst[i] == 0) {
            // @focus seg[i]
            int x = seg[i].r;
            arrowPos[arrows] = x;
            arrows = arrows + 1;
            // @kind select
            // @note 在 x = seg[i].r 处射出一支箭，能覆盖所有包含 x 的气球
            for (int j = i; j < n; j++) {
                // @kind compare
                // @focus seg[j]
                if (seg[j].l <= x && x <= seg[j].r) {
                    // @kind write
                    // @note 该气球被这支箭射爆，标记 burst[j] = 1
                    burst[j] = 1;
                }
            }
        }
    }
    // @note 输出最少箭数与每支箭的坐标
    printf("%d\n", arrows);
    for (int i = 0; i < arrows; i++) {
        printf("%d ", arrowPos[i]);
    }
    printf("\n");
    return 0;
}
