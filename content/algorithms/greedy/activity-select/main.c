#include <stdio.h>

typedef struct Interval {
    int l;
    int r;
    int id;
} Interval;

// @panel seg kind=interval start=l end=r selected=chosen
Interval seg[10];
int chosen[10];
int n;

int main() {
    scanf("%d", &n);
    // @note 读入 n 个活动区间 [l, r]，id 记录原始编号
    for (int i = 0; i < n; i++) {
        scanf("%d %d", &seg[i].l, &seg[i].r);
        seg[i].id = i + 1;
        chosen[i] = 0;
    }
    // @note 贪心第一步：按右端点 r 升序排序，结束越早留给后面的时间越多
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            // @kind compare
            // @focus seg[j], seg[j+1]
            if (seg[j].r > seg[j + 1].r) {
                int tl = seg[j].l;
                int tr = seg[j].r;
                int ti = seg[j].id;
                // @kind swap
                // @note 右端点逆序：交换相邻两个区间，排序键是 r
                seg[j].l = seg[j + 1].l;
                seg[j].r = seg[j + 1].r;
                seg[j].id = seg[j + 1].id;
                seg[j + 1].l = tl;
                seg[j + 1].r = tr;
                seg[j + 1].id = ti;
            }
        }
    }
    // @note 贪心第二步：按右端点顺序扫描，能接上就选，选完把 lastEnd 推到新的结束时间
    int lastEnd = -1;
    int count = 0;
    for (int i = 0; i < n; i++) {
        // @kind compare
        // @focus seg[i], lastEnd
        if (seg[i].l >= lastEnd) {
            // @focus seg[i]
            // @kind select
            // @note 选择第 i 个区间：开始时间不早于上一个选中区间的结束时间
            chosen[i] = 1;
            lastEnd = seg[i].r;
            count = count + 1;
        }
    }
    // @note 答案：最多可选的活动数量
    printf("%d\n", count);
    // @note 按选择顺序输出被选活动的原始编号
    for (int i = 0; i < n; i++) {
        if (chosen[i] == 1) {
            printf("%d ", seg[i].id);
        }
    }
    printf("\n");
    return 0;
}
