import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';
import { traceFromNativeSnapshots } from '@engine/native/trace';
import { createTraceView } from '@shared/trace';
import { buildFocus } from '@/viz/focus';
import { buildListPanel } from '@/viz/panels/list';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

const LIST6 = `#include <stdio.h>
#include <stdlib.h>
typedef struct Node { int data; struct Node *next; } Node;
int main() {
    Node *head = NULL;
    for (int i = 1; i <= 6; i++) {
        Node *node = (Node *)malloc(sizeof(Node));
        node->data = i * 10;
        node->next = head;
        head = node;
    }
    printf("%d", head->data);
}`;

describe.skipIf(!(has('g++') && has('gdb')))('G0 原生能力边界', () => {
  it('深度上限返回 truncated 标记，列表面板不伪装正常结束', () => {
    const result = probeNative(LIST6, { maxSnapshots: 120, maxChildren: 64, maxDepth: 4 });
    const trace = traceFromNativeSnapshots(result.snapshots, result.stdout, 'main.c', result.completed);
    const view = createTraceView(trace);
    const index = trace.steps.length - 1;
    const objects = view.objectAt(index);
    const step = trace.steps[index];
    expect([...objects.values()].some((obj) => obj.tag === 'truncated')).toBe(true);
    const scene = buildListPanel({
      step,
      index,
      objects,
      spec: { id: 'head', kind: 'list', options: { field: 'next' } },
      focus: buildFocus(step),
      changes: { cells: new Map(), changedObjects: new Set(), readCells: new Map(), writeCells: new Map() },
    });
    expect(scene.caption).toContain('已截断');
    const nodeLabels = scene.nodes.filter((node) => node.shape === 'node').map((node) => String(node.label));
    expect(nodeLabels).toEqual(['60', '50', '40', '30']);
    expect(nodeLabels.some((label) => label.includes('depth limit'))).toBe(false);
  }, 60_000);

  it('默认 C 链表模板的指针 dirty 不应每步全量', () => {
    const result = probeNative(LIST6, { maxSnapshots: 80, maxChildren: 64, maxDepth: 8 });
    const trace = traceFromNativeSnapshots(result.snapshots, result.stdout, 'main.c', result.completed);
    const counts = trace.steps.map((step) => step.dirty.filter((obj) => obj.kind === 'struct').length);
    expect(counts.some((count) => count > 0)).toBe(true);
    expect(counts.every((count) => count <= 2)).toBe(true);
  }, 60_000);

  it('合成快照：地址先消失后同址再分配生成新对象 id', () => {
    const pointer = (data: string) => ({
      kind: 'pointer' as const,
      type: 'Node *',
      address: '0x1',
      display: '0x1',
      children: [
        { name: 'data', value: { kind: 'scalar' as const, type: 'int', value: data } },
        { name: 'next', value: { kind: 'pointer' as const, type: 'Node *', address: '0', display: 'nullptr', children: [] } },
      ],
    });
    const snapshot = (line: number, value: ReturnType<typeof pointer> | { kind: 'scalar'; type: string; value: string }) => ({
      line,
      function: 'main',
      locals: [{ name: 'head', value }],
    });
    const trace = traceFromNativeSnapshots(
      [
        snapshot(1, pointer('11')),
        snapshot(2, { kind: 'scalar', type: 'Node *', value: 'nullptr' }),
        snapshot(3, pointer('22')),
      ],
      '',
      'main.c',
      true,
    );
    const first = trace.steps[0].frames[0].vars[0].val;
    const third = trace.steps[2].frames[0].vars[0].val;
    expect(first.k).toBe('ref');
    expect(third.k).toBe('ref');
    if (first.k !== 'ref' || third.k !== 'ref') throw new Error('pointer refs missing');
    expect(first.id).not.toBe(third.id);
  });

  it('两个变量指向同一节点共享同一个对象 id，不误报环', () => {
    const source = `#include <stdio.h>
typedef struct Node { int data; struct Node *next; } Node;
int main() {
    Node node = {7, NULL};
    Node *a = &node;
    Node *b = &node;
    printf("%d", a->data + b->data);
}`;
    const result = probeNative(source, { maxSnapshots: 20, maxChildren: 64, maxDepth: 8 });
    const trace = traceFromNativeSnapshots(result.snapshots, result.stdout, 'main.c', result.completed);
    const step = trace.steps[trace.steps.length - 1];
    const a = step.frames[0].vars.find((variable) => variable.name === 'a');
    const b = step.frames[0].vars.find((variable) => variable.name === 'b');
    expect(a?.val.k).toBe('ref');
    expect(b?.val.k).toBe('ref');
    if (a?.val.k !== 'ref' || b?.val.k !== 'ref') throw new Error('shared pointers are not refs');
    expect(a.val.id).toBe(b.val.id);
  }, 60_000);
});
