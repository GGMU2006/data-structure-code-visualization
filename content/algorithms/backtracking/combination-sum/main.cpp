#include <iostream>
using namespace std;
// @panel path kind=array label=当前组合 count=depth
// @panel ans kind=matrix label=答案表 trim=1
int cand[10];
int path[8];
int ans[128][8];
int ansLen[128];
int ansCount;
int n;
int target;

void dfs(int start, int remain, int depth) {
    if (remain == 0) {
        // @note 剩余金额为 0：当前组合就是一个答案，存入答案表
        ansLen[ansCount] = depth;
        for (int k = 0; k < depth; k++) {
            // @kind write
            // @focus ans[ansCount][k]
            ans[ansCount][k] = path[k];
        }
        ansCount = ansCount + 1;
        return;
    }
    // @note 从 start 开始枚举候选，允许重复使用同一个数
    for (int i = start; i < n; i++) {
        if (cand[i] > remain) {
            // @kind prune
            // @focus cand[i], remain
            // @note 候选已超过剩余金额，后面的候选更大，整段剪枝
            break;
        }
        // @kind select
        // @focus path[depth], cand[i]
        // @note 选择 cand[i]，下一层从 i 开始（可重复选），remain 减去它
        path[depth] = cand[i];
        dfs(i, remain - cand[i], depth + 1);
        // @kind write
        // @focus path[depth]
        // @note 撤销选择，回到本层尝试下一个候选
        path[depth] = 0;
    }
}

int main() {
    cin >> n >> target;
    // @note 读入 n 个互不相同的候选数与目标和
    for (int i = 0; i < n; i++) {
        cin >> cand[i];
    }
    // @note 升序排序，使候选有序，剪枝条件 cand[i] > remain 才成立
    for (int i = 1; i < n; i++) {
        int key = cand[i];
        int j = i - 1;
        while (j >= 0 && cand[j] > key) {
            // @kind compare
            // @focus cand[j], cand[j+1]
            cand[j + 1] = cand[j];
            j = j - 1;
        }
        cand[j + 1] = key;
    }
    // @note 从第一个候选、目标和、第 0 层开始搜索
    dfs(0, target, 0);
    // @note 按搜索顺序输出答案表里的每个组合
    for (int i = 0; i < ansCount; i++) {
        for (int k = 0; k < ansLen[i]; k++) {
            cout << ans[i][k] << " ";
        }
        cout << endl;
    }
    return 0;
}
