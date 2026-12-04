import type { ProblemSolution } from './types';

export const LC94_SOLUTIONS: Record<string, ProblemSolution> = {
  'lc-94': {
    code: `#include <iostream>
using namespace std;

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
};

// @panel root kind=tree label=二叉树
int out[100];
int count = 0;

TreeNode *build() {
    int value;
    cin >> value;
    if (value == -1) return nullptr;
    TreeNode *node = new TreeNode();
    node->val = value;
    node->left = build();
    node->right = build();
    return node;
}

void inorder(TreeNode *node) {
    if (node == nullptr) return;
    inorder(node->left);
    out[count++] = node->val;
    inorder(node->right);
}

int main() {
    int n;
    cin >> n;
    TreeNode *root = build();
    inorder(root);
    for (int i = 0; i < count; i++) {
        if (i > 0) cout << ' ';
        cout << out[i];
    }
    cout << '\\n';
    return 0;
}`,
  },
};
