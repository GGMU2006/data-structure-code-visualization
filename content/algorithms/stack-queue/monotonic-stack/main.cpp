#include <iostream>
using namespace std;

#define MAXSIZE 12

// @panel A kind=array label=数组 A bars=1 count=n
// @panel st kind=stackQueue label=单调栈（存下标） st top=top orientation=vertical
int A[MAXSIZE];
int ans[MAXSIZE];

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        // @focus A[i]
        cin >> A[i];
        ans[i] = -1;
    }
    int st[MAXSIZE];
    int top = -1;
    // @note 栈里存的是下标，这些下标对应的 A 值从栈底到栈顶单调不增
    for (int i = 0; i < n; i++) {
        // @note 当前元素比栈顶大，说明栈顶元素终于等到了它的“下一个更大元素”
        while (top >= 0 && A[st[top]] < A[i]) {
            // @kind select
            // @focus A[i], st[top], top
            ans[st[top]] = A[i];
            top = top - 1;
        }
        top = top + 1;
        // @kind write
        // @focus st[top], top
        // @note 把弹出的都处理完后，当前下标入栈，继续保持单调性
        st[top] = i;
    }
    // @note 最后仍留在栈里的下标右边没有更大的数，答案保持 -1
    for (int i = 0; i < n; i++) {
        // @kind answer
        // @focus ans[i], A[i]
        cout << ans[i] << " ";
    }
    cout << endl;
    return 0;
}
