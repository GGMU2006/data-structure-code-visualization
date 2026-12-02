#include <iostream>
using namespace std;
// @panel board kind=matrix label=棋盘（1 表示放皇后） rows=n cols=n
// @panel pos kind=array label=每行皇后所在列（1 基） count=n
int board[8][8];
int pos[8];
int ans[64][8];
int n;
int total;

bool isSafe(int row, int col) {
    for (int i = 0; i < row; i++) {
        // @kind compare
        // @focus pos[i]
        if (pos[i] == col + 1) {
            // @kind prune
            // @note 这一列已经有皇后，本位置不可放
            return false;
        }
        int d = pos[i] - 1 - col;
        if (d == row - i || d == -row + i) {
            // @kind prune
            // @note 与第 i 行的皇后在同一条对角线上，剪枝
            return false;
        }
    }
    return true;
}

void solve(int row) {
    if (row == n) {
        for (int c = 0; c < n; c++) {
            ans[total][c] = pos[c];
        }
        total = total + 1;
        // @note 摆满 n 行：找到一个合法解，记入答案表
        return;
    }
    // @note 在第 row 行逐列尝试，isSafe 负责剪掉同列与同对角线的位置
    for (int col = 0; col < n; col++) {
        // @kind compare
        // @focus board[row][col]
        if (isSafe(row, col)) {
            // @kind select
            // @focus board[row][col], pos[row]
            // @note 位置安全：放下皇后，进入下一行
            board[row][col] = 1;
            pos[row] = col + 1;
            solve(row + 1);
            // @kind write
            // @focus board[row][col]
            // @note 撤销：拿掉皇后，尝试本行的下一列
            board[row][col] = 0;
            pos[row] = 0;
        }
    }
}

int main() {
    cin >> n;
    // @note 读入棋盘大小 N（N <= 6），答案表初始为空
    total = 0;
    solve(0);
    // @note 第一行输出解的个数，之后每行输出一种摆法（每行皇后的列号）
    cout << total << endl;
    for (int i = 0; i < total; i++) {
        for (int c = 0; c < n; c++) {
            cout << ans[i][c] << " ";
        }
        cout << endl;
    }
    return 0;
}
