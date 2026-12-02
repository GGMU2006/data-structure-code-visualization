#include <iostream>
using namespace std;
// @panel used kind=array label=使用标记 count=n
// @panel board kind=matrix label=决策表（层, 候选） trim=1
int a[8];
bool used[8];
int board[8][8];
int path[8];
int n;

void dfs(int depth) {
    if (depth == n) {
        // @note 已选满 n 个数：得到一个完整排列
        for (int i = 0; i < n; i++) {
            // @kind visit
            // @focus path[i]
            cout << path[i] << " ";
        }
        cout << endl;
        return;
    }
    // @note 第 depth 层按顺序尝试每个还没用过的候选，这就是决策树的横向分支
    for (int i = 0; i < n; i++) {
        if (!used[i]) {
            // @kind select
            // @focus board[depth][i], used[i]
            // @note 选择候选 a[i]：标记已用，并在决策表第 depth 行记下这次选择
            used[i] = true;
            board[depth][i] = 1;
            path[depth] = a[i];
            dfs(depth + 1);
            // @kind write
            // @focus board[depth][i], used[i]
            // @note 撤销选择：回溯到本层，清空标记，换下一个候选继续尝试
            board[depth][i] = 0;
            used[i] = false;
        }
    }
}

int main() {
    cin >> n;
    // @note 读入 n 个互不相同的整数
    for (int i = 0; i < n; i++) {
        cin >> a[i];
        used[i] = false;
    }
    // @note 先升序排序，保证全排列按字典序输出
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
    // @note 从第 0 层开始深度优先搜索
    dfs(0);
    return 0;
}
