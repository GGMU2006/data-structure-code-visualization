/** 编辑器内置示例模板：覆盖链表、树、排序、DP、递归与 Python。 */

export interface TemplateFile {
  id: string;
  path: string;
  source: string;
}

export interface Template {
  id: string;
  name: string;
  language: 'c' | 'cpp' | 'python';
  description: string;
  files: TemplateFile[];
  entryId: string;
  /** 模板自带的示例 stdin，载入时填入输入面板 */
  stdin?: string;
}

const LIST_C = `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int data;
    struct Node *next;
} Node;

// @panel head kind=list label=单链表 field=next
int main() {
    Node *head = NULL;
    Node *tail = NULL;
    // @note 依次插入 3 个结点
    for (int i = 1; i <= 3; i++) {
        Node *node = (Node *)malloc(sizeof(Node));
        node->data = i * 10;
        node->next = NULL;
        if (head == NULL) {
            head = tail = node;
        } else {
            // @note 接到表尾，再移动 tail
            tail->next = node;
            tail = node;
        }
    }
    // @note 从头遍历输出
    for (Node *p = head; p != NULL; p = p->next) {
        printf("%d ", p->data);
    }
    printf("\\n");
    return 0;
}
`;

const TREE_C = `#include <stdio.h>
#include <stdlib.h>

typedef struct TreeNode {
    int value;
    struct TreeNode *left;
    struct TreeNode *right;
} TreeNode;

// @panel root kind=tree label=二叉树
TreeNode *insert(TreeNode *root, int value) {
    // @note 空位置就是新结点该在的地方
    if (root == NULL) {
        TreeNode *node = (TreeNode *)malloc(sizeof(TreeNode));
        node->value = value;
        node->left = NULL;
        node->right = NULL;
        return node;
    }
    // @note 比根小往左走，比根大往右走
    if (value < root->value) root->left = insert(root->left, value);
    else root->right = insert(root->right, value);
    return root;
}

void preorder(TreeNode *root) {
    if (root == NULL) return;
    // @note 访问根
    printf("%d ", root->value);
    preorder(root->left);
    preorder(root->right);
}

int main() {
    TreeNode *root = NULL;
    int values[6] = {5, 3, 8, 1, 4, 9};
    for (int i = 0; i < 6; i++) {
        root = insert(root, values[i]);
    }
    preorder(root);
    printf("\\n");
    return 0;
}
`;

const CPP_LCS = `#include <iostream>
using namespace std;

// @panel dp kind=matrix label=dp 表 trim=1
int dp[20][20];

int main() {
    char s[20];
    char t[20];
    cin >> s >> t;
    int n = 0;
    int m = 0;
    while (s[n] != 0) n++;
    while (t[m] != 0) m++;
    // @note 边界：空串的 LCS 为 0，dp 表第 0 行/列保持 0
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            // @kind compare
            // @focus dp[i][j], s[i - 1], t[j - 1]
            if (s[i - 1] == t[j - 1]) {
                // @kind write
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                int up = dp[i - 1][j];
                int left = dp[i][j - 1];
                dp[i][j] = up > left ? up : left;
            }
        }
    }
    cout << "LCS = " << dp[n][m] << endl;
    return 0;
}
`;

const SORT_C = `#include <stdio.h>

// @panel A kind=array label=数组 A bars=1 count=n
int A[50];

int main() {
    int n = 6;
    int data[6] = {5, 1, 4, 2, 8, 3};
    for (int i = 0; i < n; i++) A[i] = data[i];
    // @note 选择排序：每轮选出最小值放到前面
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++) {
            // @kind compare
            // @focus A[j], A[min]
            if (A[j] < A[min]) min = j;
        }
        if (min != i) {
            int temp = A[i];
            // @kind swap
            // @note 交换 A[i] 与 A[min]
            A[i] = A[min];
            A[min] = temp;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", A[i]);
    printf("\\n");
    return 0;
}
`;

const DP_C = `#include <stdio.h>

// @panel dp kind=matrix label=dp 表 rows=n cols=n
int dp[20][20];

int main() {
    int n = 5;
    dp[0][0] = 1;
    // @note dp[i][j] = 走到 (i,j) 的路径数
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            if (i == 0 && j == 0) continue;
            // @kind write
            // @focus dp[i][j]
            dp[i][j] = (i > 0 ? dp[i - 1][j] : 0) + (j > 0 ? dp[i][j - 1] : 0);
            // @note 从上方或左方转移过来
        }
    }
    printf("%d\\n", dp[n - 1][n - 1]);
    return 0;
}
`;

const RECURSION_C = `#include <stdio.h>

// @panel fib kind=array label=记忆化数组 count=12
int memo[20];

int fib(int n) {
    // @note 递归出口
    if (n <= 1) return n;
    // @note 已经算过就直接用（记忆化）
    if (memo[n] != 0) return memo[n];
    memo[n] = fib(n - 1) + fib(n - 2);
    return memo[n];
}

int main() {
    for (int i = 0; i < 20; i++) memo[i] = 0;
    memo[0] = 0;
    memo[1] = 1;
    printf("%d\\n", fib(10));
    return 0;
}
`;

const POINTER_C = `#include <stdio.h>

void swap(int *a, int *b) {
    // @note 通过指针交换两个变量
    int temp = *a;
    *a = *b;
    *b = temp;
}

int main() {
    int x = 3;
    int y = 7;
    swap(&x, &y);
    printf("%d %d\\n", x, y);
    return 0;
}
`;

const PY_LCS = `# @panel dp kind=matrix label=dp 表
s = "abcde"
t = "ace"
# @note dp[i][j] 表示 s 前 i 个字符与 t 前 j 个字符的 LCS 长度
dp = [[0] * (len(t) + 1) for _ in range(len(s) + 1)]
for i in range(1, len(s) + 1):
    for j in range(1, len(t) + 1):
        if s[i - 1] == t[j - 1]:
            # @kind write
            # @focus dp[i][j]
            # @note 字符相等，长度加一
            dp[i][j] = dp[i - 1][j - 1] + 1
        else:
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
            # @note 否则取上方或左方的较大值
print(dp[len(s)][len(t)])
`;

const PY_SORT = `# @panel arr kind=array label=列表 arr
arr = [5, 1, 4, 2, 8, 3]
# @note 插入排序：把当前元素插到前面已排序部分的正确位置
for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        # @kind write
        # @note 比 key 大的元素后移
        arr[j + 1] = arr[j]
        j -= 1
    arr[j + 1] = key
print(arr)
`;

const CPP_SORT = `#include <iostream>
using namespace std;

// @panel A kind=array label=数组 A bars=1 count=n
int A[50];

int main() {
    int n = 6;
    int data[6] = {5, 2, 4, 1, 3, 6};
    for (int i = 0; i < n; i++) A[i] = data[i];
    bool swapped = true;
    // @note C++ 子集：bool / new / delete / nullptr；cout/cin 已按 C++ 风格支持
    int *count = new int(0);
    while (swapped) {
        swapped = false;
        for (int i = 0; i + 1 < n; i++) {
            // @kind compare
            // @focus A[i], A[i+1]
            if (A[i] > A[i + 1]) {
                int temp = A[i];
                // @kind swap
                // @note 交换相邻元素
                A[i] = A[i + 1];
                A[i + 1] = temp;
                swapped = true;
                *count = *count + 1;
            }
        }
    }
    for (int i = 0; i < n; i++) cout << A[i] << " ";
    cout << endl;
    int swaps = *count;
    delete count;
    int *p = nullptr;
    // @note 空指针判断，避免解引用
    if (p == nullptr) cout << "swaps: " << swaps << endl;
    return 0;
}
`;

export const TEMPLATES: Template[] = [
  { id: 'list', name: '单链表遍历', language: 'c', description: '指针与链表结点', files: [{ id: 'main.c', path: 'main.c', source: LIST_C }], entryId: 'main.c' },
  { id: 'tree', name: '二叉树递归与遍历', language: 'c', description: '递归调用栈与树结构', files: [{ id: 'main.c', path: 'main.c', source: TREE_C }], entryId: 'main.c' },
  { id: 'sort', name: '选择排序', language: 'c', description: '数组比较与交换', files: [{ id: 'main.c', path: 'main.c', source: SORT_C }], entryId: 'main.c' },
  { id: 'dp', name: '不同路径 DP', language: 'c', description: '二维 DP 表', files: [{ id: 'main.c', path: 'main.c', source: DP_C }], entryId: 'main.c' },
  { id: 'recursion', name: '记忆化斐波那契', language: 'c', description: '递归 + 记忆化数组', files: [{ id: 'main.c', path: 'main.c', source: RECURSION_C }], entryId: 'main.c' },
  { id: 'pointer', name: '指针交换', language: 'c', description: '指针参数与取地址', files: [{ id: 'main.c', path: 'main.c', source: POINTER_C }], entryId: 'main.c' },
  { id: 'cpp-sort', name: 'C++：iostream 冒泡排序', language: 'cpp', description: 'C++ 子集：cin/cout、new/delete、bool、nullptr', files: [{ id: 'main.cpp', path: 'main.cpp', source: CPP_SORT }], entryId: 'main.cpp' },
  { id: 'cpp-lcs', name: 'C++：LCS（cin/cout）', language: 'cpp', description: '真实 C++ 风格输入输出 + 二维 DP', files: [{ id: 'main.cpp', path: 'main.cpp', source: CPP_LCS }], entryId: 'main.cpp', stdin: 'ABCDBA BDCABA\n' },
  { id: 'py-lcs', name: 'Python：LCS', language: 'python', description: 'Python 二维 DP', files: [{ id: 'main.py', path: 'main.py', source: PY_LCS }], entryId: 'main.py' },
  { id: 'py-sort', name: 'Python：插入排序', language: 'python', description: 'Python 列表原地更新', files: [{ id: 'main.py', path: 'main.py', source: PY_SORT }], entryId: 'main.py' },
];

export function templateById(id: string): Template | undefined {
  return TEMPLATES.find((template) => template.id === id);
}
