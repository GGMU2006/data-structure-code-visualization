#include <iostream>
using namespace std;

// @panel T kind=array label=散列表（0表示空） count=size
int T[11];
int n;

int main() {
    int size, q;
    cin >> n >> size >> q;
    for (int i = 0; i < n; i++) {
        int key;
        cin >> key;
        int h = key % size;
        // @note 线性探测：该槽被占了就看下一格，走到表尾回绕到 0
        while (T[h] != 0) {
            // @kind compare
            // @focus T[h], h
            h = (h + 1) % size;
        }
        // @kind write
        // @focus T[h]
        // @note 找到空槽，把关键字放进去
        T[h] = key;
    }
    // @note 输出整张表：0 表示这个槽还空着
    for (int i = 0; i < size; i++) {
        cout << T[i] << " ";
    }
    cout << endl;
    for (int t = 0; t < q; t++) {
        int key;
        cin >> key;
        int h = key % size;
        int cnt = 0;
        int pos = -1;
        // @note 查找走和插入完全相同的探测路径：碰到空槽就说明不存在
        while (cnt < size) {
            // @kind compare
            // @focus T[h], key
            cnt++;
            if (T[h] == key) {
                pos = h;
                break;
            }
            if (T[h] == 0) break;
            h = (h + 1) % size;
        }
        if (pos >= 0) {
            // @kind answer
            cout << "search " << key << ": found at " << pos << ", probe = " << cnt << endl;
        } else {
            // @kind prune
            cout << "search " << key << ": not found, probe = " << cnt << endl;
        }
    }
    return 0;
}
