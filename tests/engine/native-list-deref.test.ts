import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';
import { traceFromNativeSnapshots } from '@engine/native/trace';
import { createTraceView } from '@shared/trace';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe.skipIf(!(has('g++') && has('gdb')))('G0 原生指针链表最小解引用', () => {
  it('默认 C 链表可从 head 沿 next 找到 3 个节点', () => {
    const source = `#include <stdio.h>
#include <stdlib.h>
typedef struct Node {
    int data;
    struct Node *next;
} Node;
int main() {
    Node *head = NULL;
    Node *tail = NULL;
    for (int i = 1; i <= 3; i++) {
        Node *node = (Node *)malloc(sizeof(Node));
        node->data = i * 10;
        node->next = NULL;
        if (head == NULL) {
            head = tail = node;
        } else {
            tail->next = node;
            tail = node;
        }
    }
    printf("%d %d %d", head->data, head->next->data, head->next->next->data);
}`;
    const result = probeNative(source, { maxSnapshots: 100, maxChildren: 64 });
    expect(result.stdout.trim()).toBe('10 20 30');
    const trace = traceFromNativeSnapshots(result.snapshots, result.stdout, 'main.c', result.completed);
    const view = createTraceView(trace);
    const last = view.objectAt(trace.steps.length - 1);
    const headRef = trace.steps[trace.steps.length - 1].frames[0].vars.find((variable) => variable.name === 'head');
    expect(headRef?.val.k).toBe('ref');
    if (headRef?.val.k !== 'ref') throw new Error('head is not a ref');
    const chain: number[] = [];
    const labels: string[] = [];
    let current = last.get(headRef.val.id);
    while (current && chain.length < 5) {
      chain.push(current.id);
      labels.push(String(current.fields?.data?.k === 'prim' ? current.fields.data.v : '?'));
      const next = current.fields?.next;
      if (!next || next.k !== 'ref') break;
      current = last.get(next.id);
    }
    expect(chain).toHaveLength(3);
    expect(labels).toEqual(['10', '20', '30']);
  }, 60_000);
});
