import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';
import { traceFromNativeSnapshots } from '@engine/native/trace';
import { createTraceView } from '@shared/trace';
import { buildFocus } from '@/viz/focus';
import { buildTreePanel } from '@/viz/panels/tree';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe.skipIf(!(has('g++') && has('gdb')))('G0 原生指针树最小解引用', () => {
  it('默认 C 二叉树在 TreePanel 中画出根/左右/3 个节点', () => {
    const source = `#include <stdio.h>
#include <stdlib.h>
typedef struct TreeNode {
    int val;
    struct TreeNode *left;
    struct TreeNode *right;
} TreeNode;
int main() {
    TreeNode *root = (TreeNode *)malloc(sizeof(TreeNode));
    root->val = 1;
    root->left = (TreeNode *)malloc(sizeof(TreeNode));
    root->left->val = 2;
    root->left->left = NULL;
    root->left->right = NULL;
    root->right = (TreeNode *)malloc(sizeof(TreeNode));
    root->right->val = 3;
    root->right->left = NULL;
    root->right->right = NULL;
    printf("%d %d %d", root->val, root->left->val, root->right->val);
}`;
    const result = probeNative(source, { maxSnapshots: 120, maxChildren: 64, maxDepth: 8 });
    expect(result.stdout.trim()).toBe('1 2 3');
    const trace = traceFromNativeSnapshots(result.snapshots, result.stdout, 'main.c', result.completed);
    const view = createTraceView(trace);
    const step = trace.steps[trace.steps.length - 1];
    const objects = view.objectAt(trace.steps.length - 1);
    const scene = buildTreePanel({
      step,
      index: trace.steps.length - 1,
      objects,
      spec: { id: 'root', kind: 'tree', label: '树', options: {} },
      focus: buildFocus(step),
      changes: { cells: new Map(), changedObjects: new Set(), readCells: new Map(), writeCells: new Map() },
    });
    expect(scene.caption).toContain('3');
    expect(scene.nodes.filter((node) => node.shape === 'node')).toHaveLength(3);
    const rootVar = step.frames[0].vars.find((variable) => variable.name === 'root');
    expect(rootVar?.val.k).toBe('ref');
    if (rootVar?.val.k !== 'ref') throw new Error('root is not a ref');
    const root = objects.get(rootVar.val.id);
    expect(root?.fields?.left?.k).toBe('ref');
    expect(root?.fields?.right?.k).toBe('ref');
  }, 60_000);
});
