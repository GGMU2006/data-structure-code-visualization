#include <iostream>
using namespace std;
// @panel cur kind=array label=当前子集 count=len
// @panel ans kind=matrix label=子集结果表 trim=1
int a[8];
int cur[8];
int ans[128][8];
int ansLen[128];
int len;
int n;
int count;

void dfs(int idx) {
    if (idx == n) {
        ansLen[count] = len;
        for (int k = 0; k < len; k++) {
            // @kind write
            // @focus ans[count][k]
            ans[count][k] = cur[k];
        }
        count = count + 1;
        // @note 所有元素都处理完：当前 cur 是一个子集，存入结果表
        return;
    }
    // @note 分支一：不选 a[idx]，直接处理下一个元素
    // @focus a[idx]
    dfs(idx + 1);
    // @kind select
    // @focus cur[len], a[idx]
    // @note 分支二：选 a[idx]，加入当前子集
    cur[len] = a[idx];
    len = len + 1;
    dfs(idx + 1);
    // @kind write
    // @focus cur[len-1]
    // @note 撤销选择：把 a[idx] 移出当前子集，回到分支一的状态
    cur[len - 1] = 0;
    len = len - 1;
}

int main() {
    cin >> n;
    // @note 读入 n 个整数，准备枚举全部 2^n 个子集
    for (int i = 0; i < n; i++) {
        cin >> a[i];
    }
    // @note 从下标 0 开始递归，每个元素都有“选 / 不选”两条分支
    dfs(0);
    // @note 按搜索顺序输出结果表：空集用 {} 表示
    for (int i = 0; i < count; i++) {
        cout << "{";
        for (int k = 0; k < ansLen[i]; k++) {
            if (k > 0) {
                cout << " ";
            }
            cout << ans[i][k];
        }
        cout << "}" << endl;
    }
    return 0;
}
