import { describe, expect, it } from 'vitest';
import { runC } from '../../engine/cinterp';
import { validateTrace } from '../../shared/trace';

const linkedListSource = `
#include <stdio.h>
#include <stdlib.h>

struct Node {
    int val;
    struct Node *next;
};

struct Node *head = NULL;

struct Node *createNode(int value) {
    struct Node *node = (struct Node *)malloc(sizeof(struct Node));
    node->val = value;
    node->next = NULL;
    return node;
}

void append(int value) {
    struct Node *node = createNode(value);
    if (head == NULL) {
        head = node;
        return;
    }
    struct Node *cur = head;
    while (cur->next != NULL) {
        cur = cur->next;
    }
    cur->next = node;
}

void traverse() {
    struct Node *cur = head;
    while (cur != NULL) {
        printf("%d", cur->val);
        if (cur->next != NULL) printf(" -> ");
        cur = cur->next;
    }
    printf("\\n");
}

int main() {
    for (int i = 1; i <= 4; i++) {
        append(i * 10);
    }
    traverse();
    return 0;
}
`;

const bstSource = `
#include <stdio.h>
#include <stdlib.h>

struct TreeNode {
    int val;
    struct TreeNode *left;
    struct TreeNode *right;
};

struct TreeNode *insert(struct TreeNode *root, int value) {
    if (root == NULL) {
        struct TreeNode *node = (struct TreeNode *)malloc(sizeof(struct TreeNode));
        node->val = value;
        node->left = NULL;
        node->right = NULL;
        return node;
    }
    if (value < root->val) {
        root->left = insert(root->left, value);
    } else {
        root->right = insert(root->right, value);
    }
    return root;
}

void inorder(struct TreeNode *root) {
    if (root == NULL) return;
    inorder(root->left);
    printf("%d ", root->val);
    inorder(root->right);
}

int main() {
    struct TreeNode *root = NULL;
    int values[6] = {5, 3, 8, 1, 4, 9};
    for (int i = 0; i < 6; i++) {
        root = insert(root, values[i]);
    }
    inorder(root);
    printf("\\n");
    return 0;
}
`;

const fibSource = `
/*
 * 递归斐波那契数列：
 * 用调用栈深度展示递归展开过程，方便渲染层观察 frames 的变化。
 * 这里从 0 到 10 依次输出，最后再求一次 fib(12) 验证大一点的调用树。
 */
#include <stdio.h>

long long fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

long long fibIter(int n) {
    long long a = 0;
    long long b = 1;
    for (int i = 0; i < n; i++) {
        long long next = a + b;
        a = b;
        b = next;
    }
    return a;
}

int main() {
    for (int i = 0; i <= 10; i++) {
        printf("%lld ", fib(i));
    }
    printf("\\n");
    printf("%lld\\n", fib(12));
    printf("%lld\\n", fibIter(12));
    return 0;
}
`;

const bfsSource = `
#include <stdio.h>

int main() {
    int n = 5;
    int graph[5][5] = {
        {0, 1, 1, 0, 0},
        {1, 0, 0, 1, 0},
        {1, 0, 0, 1, 1},
        {0, 1, 1, 0, 0},
        {0, 0, 1, 0, 0}
    };
    int visited[5];
    for (int i = 0; i < n; i++) visited[i] = 0;
    int queue[5];
    int front = 0, rear = 0;
    queue[rear++] = 0;
    visited[0] = 1;
    while (front < rear) {
        int u = queue[front++];
        printf("%d ", u);
        for (int v = 0; v < n; v++) {
            if (graph[u][v] == 1 && visited[v] == 0) {
                visited[v] = 1;
                queue[rear++] = v;
            }
        }
    }
    printf("\\n");
    return 0;
}
`;

const knapsackSource = `
/*
 * 0/1 背包：用二维 dp 表逐行推进，方便渲染层观察 matrix 对象的行填充。
 */
#include <stdio.h>

int max(int a, int b) {
    return a > b ? a : b;
}

int main() {
    int n = 4;
    int cap = 5;
    int weight[5] = {0, 2, 3, 4, 5};
    int value[5] = {0, 3, 4, 5, 6};
    int dp[5][6];
    for (int i = 0; i <= n; i++) {
        for (int w = 0; w <= cap; w++) {
            dp[i][w] = 0;
        }
    }
    for (int i = 1; i <= n; i++) {
        for (int w = 0; w <= cap; w++) {
            if (weight[i] <= w) {
                dp[i][w] = max(dp[i - 1][w], dp[i - 1][w - weight[i]] + value[i]);
            } else {
                dp[i][w] = dp[i - 1][w];
            }
        }
    }
    printf("%d\\n", dp[n][cap]);
    return 0;
}
`;

interface AlgorithmCase {
  name: string;
  source: string;
  expect: string;
  minSteps: number;
  minDepth?: number;
  /** 纯数值递归程序里没有指针对象，跳过 Ref 断言 */
  checkRef?: boolean;
}

const cases: AlgorithmCase[] = [
  { name: '单链表尾插与遍历', source: linkedListSource, expect: '10 -> 20 -> 30 -> 40\n', minSteps: 50 },
  { name: '二叉排序树插入与中序', source: bstSource, expect: '1 3 4 5 8 9 \n', minSteps: 50, minDepth: 3 },
  { name: '递归斐波那契', source: fibSource, expect: '0 1 1 2 3 5 8 13 21 34 55 \n144\n144\n', minSteps: 200, minDepth: 6, checkRef: false },
  { name: '邻接矩阵 BFS', source: bfsSource, expect: '0 1 2 3 4 \n', minSteps: 40 },
  { name: '0/1 背包二维 dp', source: knapsackSource, expect: '7\n', minSteps: 50, minDepth: 2 },
];

describe('cinterp 真实算法程序', () => {
  it('程序行数在 30–80 行之间', () => {
    for (const item of cases) {
      const lines = item.source.trim().split('\n').length;
      expect(lines, item.name).toBeGreaterThanOrEqual(30);
      expect(lines, item.name).toBeLessThanOrEqual(80);
    }
  });

  it.each(cases)('$name', (item) => {
    const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source: item.source }] });
    expect(trace.error?.message).toBeUndefined();
    const text = trace.steps.map((step) => step.out ?? '').join('');
    expect(text).toBe(item.expect);
    expect(trace.steps.length).toBeGreaterThan(item.minSteps);
    expect(validateTrace(trace)).toEqual([]);
    expect(trace.stats?.steps).toBe(trace.steps.length);
    if (item.minDepth !== undefined) expect(trace.stats?.maxDepth).toBeGreaterThanOrEqual(item.minDepth);
    if (item.checkRef !== false) {
      const hasRef = trace.steps.some((step) => step.frames.some((frame) => frame.vars.some((variable) => variable.val.k === 'ref')));
      expect(hasRef, `${item.name} 的帧中应有 Ref`).toBe(true);
    }
  });

  it('链表中指针变量以 Ref 出现，结点 kind 为 node', () => {
    const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source: linkedListSource }] });
    const pointerRefs = trace.steps.flatMap((step) => step.frames).flatMap((frame) => frame.vars);
    expect(pointerRefs.some((variable) => (variable.name === 'head' || variable.name === 'cur') && variable.val.k === 'ref')).toBe(true);
    const nodes = trace.steps.flatMap((step) => step.dirty).filter((obj) => obj.kind === 'node');
    expect(nodes.length).toBeGreaterThan(0);
    expect(nodes.some((obj) => obj.fields?.val !== undefined && obj.fields?.next !== undefined)).toBe(true);
  });

  it('BST 递归调用帧逐步加深', () => {
    const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source: bstSource }] });
    const depths = trace.steps.map((step) => step.frames.length);
    expect(Math.max(...depths)).toBeGreaterThanOrEqual(3);
    expect(depths.some((depth) => depth === 1)).toBe(true);
  });

  it('背包 dp 表以 matrix 对象出现', () => {
    const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source: knapsackSource }] });
    const matrix = trace.steps.flatMap((step) => step.dirty).find((obj) => obj.kind === 'matrix');
    expect(matrix).toBeDefined();
    expect(matrix?.rows?.length).toBe(5);
    expect(matrix?.rows?.[0].length).toBe(6);
  });
});
