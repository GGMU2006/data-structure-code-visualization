#include <iostream>

using namespace std;

// @panel parent kind=forest label=并查集森林（父数组）
int parent[7];
int n;

int find(int x) {
    // @note 沿父指针一路走到根；顺手把 x 挂到爷爷结点上，路径减半
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int main() {
    int m;
    cin >> n >> m;
    // @note 初始化：每个元素自成一个集合，父指针指向自己
    for (int i = 0; i < n; i++) {
        // @focus parent[i], i
        parent[i] = i;
    }
    for (int k = 0; k < m; k++) {
        int a, b;
        cin >> a >> b;
        int ra = find(a);
        int rb = find(b);
        // @kind compare
        // @focus ra, rb, parent[ra]
        // @note 两个根不同才需要合并；相同说明早就属于同一个集合
        if (ra != rb) {
            // @kind write
            // @note 把 a 的根挂到 b 的根下面，两棵树合成一棵
            parent[ra] = rb;
        }
    }
    // @note 依次查询每个元素的根，查询途中会顺便压缩路径
    for (int i = 0; i < n; i++) {
        // @kind visit
        // @focus parent[i], i
        int root = find(i);
        cout << root << " ";
    }
    cout << "\n";
    // @note 父指针指向自己的就是根，根的个数就是集合个数
    int count = 0;
    for (int i = 0; i < n; i++) {
        if (parent[i] == i) count++;
    }
    cout << "sets = " << count << "\n";
    return 0;
}
