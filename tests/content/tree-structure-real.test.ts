import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { treeBindingFromTrace } from '@shared/binding';

function bindingFor(source: string) {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 },
  });
  const index = trace.steps.findLastIndex((step) => step.frames.some((frame) => frame.vars.some((variable) => variable.name === 'root' && variable.val.k === 'ref')));
  const binding = treeBindingFromTrace(trace, index, { entry: 'editor', runId: 'real-tree', variable: 'root' });
  return { trace, binding };
}

describe('S1 真实源码树诊断', () => {
  it('真实 C++ 环树保留诊断', () => {
    const { trace, binding } = bindingFor(`#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int main(){
    Node a; Node b;
    a.val = 1; b.val = 2;
    a.left = &b; a.right = nullptr;
    b.left = &a; b.right = nullptr;
    Node *root = &a;
    cout << root->val;
}`);
    expect(trace.output?.trim()).toBe('1');
    expect(binding.snapshot.complete).toBe(false);
    expect(binding.snapshot.diagnostics.join(' ')).toContain('未找到根');
  });

  it('真实 C++ 共享孩子保留诊断', () => {
    const { binding } = bindingFor(`#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int main(){
    Node a; Node b;
    a.val = 1; b.val = 2;
    a.left = &b; a.right = &b;
    b.left = nullptr; b.right = nullptr;
    Node *root = &a;
    cout << root->val;
}`);
    expect(binding.snapshot.diagnostics.join(' ')).toContain('多个父节点');
  });
});
