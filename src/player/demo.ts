/** 人工构造的演示轨迹：用于在引擎完成前验证播放器与渲染器。 */

import type { Obj, Step, Trace, Val } from '@shared/trace';
import type { PanelSpec } from '@shared/scene';
import { computeStats } from '@shared/trace';

export const DEMO_SOURCE = `#include <iostream>
using namespace std;
int main() {
    int A[5] = {5, 2, 9, 1, 7};
    int n = 5;
    // @note 第 i 轮：把 A[i..n-1] 里的最小值换到 A[i]
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++) {
            // @kind compare
            if (A[j] < A[min]) min = j;
        }
        if (min != i) {
            // @kind swap
            int t = A[i]; A[i] = A[min]; A[min] = t;
        }
    }
    cout << "排序结果: ";
    for (int i = 0; i < n; i++) cout << A[i] << " ";
    cout << endl;
    return 0;
}`;

const prim = (value: number | string): Val =>
  typeof value === 'number' ? { k: 'prim', t: 'int', v: String(value) } : { k: 'prim', t: 'const char*', v: `"${value}"` };

export interface DemoTrace {
  trace: Trace;
  source: string;
  panels: PanelSpec[];
}

export function createDemoTrace(): DemoTrace {
  const values = [5, 2, 9, 1, 7];
  let version = 0;
  const steps: Step[] = [];
  let output = '';

  const arrayObj = (snapshot: number[]): Obj => ({
    id: 1,
    ver: (version += 1),
    kind: 'array',
    type: 'int[5]',
    elems: snapshot.map((value) => prim(value)),
    alive: true,
  });

  const push = (
    line: number,
    dirty: Obj[],
    explain: Step['explain'],
    kind: Step['kind'] = 'line',
    vars: Array<{ name: string; val: Val }> = [],
    outputChunk?: string,
  ) => {
    if (outputChunk) output += outputChunk;
    steps.push({
      i: steps.length,
      file: 'main.c',
      line,
      kind,
      frames: [
        {
          depth: 0,
          fn: 'main',
          line,
          file: 'main.c',
          vars: [
            { name: 'A', val: { k: 'ref', id: 1 }, scope: 'local' },
            { name: 'n', val: prim(5), scope: 'local' },
            ...vars.map((item) => ({ ...item, scope: 'local' as const })),
          ],
        },
      ],
      dirty,
      removed: [],
      out: outputChunk,
      explain,
    });
  };

  const current = [...values];
  push(4, [arrayObj(current)], { note: '数组 A 初始化：{5, 2, 9, 1, 7}' });
  push(5, [], { note: 'n = 5' }, 'line', [{ name: 'n', val: prim(5) }]);

  for (let i = 0; i < current.length - 1; i += 1) {
    push(7, [], { note: `第 ${i + 1} 轮：在 A[${i}..${current.length - 1}] 中找最小值` }, 'line', [
      { name: 'i', val: prim(i) },
    ]);
    let minIndex = i;
    push(8, [], { note: `假设 A[${i}] = ${current[i]} 最小` }, 'line', [
      { name: 'i', val: prim(i) },
      { name: 'min', val: prim(minIndex) },
    ]);
    for (let j = i + 1; j < current.length; j += 1) {
      push(
        10,
        [],
        {
          kind: 'compare',
          note: `比较 A[${j}] = ${current[j]} 与 A[min] = ${current[minIndex]}`,
          focus: [`A[${j}]`, `A[${minIndex}]`, 'j', 'min'],
        },
        'line',
        [
          { name: 'i', val: prim(i) },
          { name: 'j', val: prim(j) },
          { name: 'min', val: prim(minIndex) },
        ],
      );
      if (current[j] < current[minIndex]) {
        minIndex = j;
        push(10, [], { kind: 'write', note: `A[${j}] 更小，更新 min = ${j}`, focus: [`A[${j}]`, 'min'] }, 'line', [
          { name: 'i', val: prim(i) },
          { name: 'j', val: prim(j) },
          { name: 'min', val: prim(minIndex) },
        ]);
      }
    }
    if (minIndex !== i) {
      const temp = current[i];
      current[i] = current[minIndex];
      current[minIndex] = temp;
      push(14, [arrayObj(current)], { kind: 'swap', note: `交换 A[${i}] 与 A[${minIndex}]`, focus: [`A[${i}]`, `A[${minIndex}]`] }, 'line', [
        { name: 'i', val: prim(i) },
        { name: 'min', val: prim(minIndex) },
      ]);
    } else {
      push(12, [], { note: `A[${i}] 已经是本轮最小值，无需交换`, focus: [`A[${i}]`] }, 'line', [
        { name: 'i', val: prim(i) },
        { name: 'min', val: prim(minIndex) },
      ]);
    }
  }

  push(17, [], { note: '排序完成，从 A[0] 到 A[4] 输出结果' }, 'io', [
    { name: 'i', val: prim(0) },
  ], '排序结果: ');
  push(18, [], { note: '逐个打印元素：1 2 5 7 9' }, 'io', [{ name: 'i', val: prim(4) }], '1 2 5 7 9 \n');
  push(19, [], { note: '程序结束，返回 0' }, 'end');

  const stats = computeStats(steps, output.length);
  const trace: Trace = {
    meta: { language: 'c', files: [{ id: 'main.c', path: 'main.c' }] },
    steps,
    stats,
  };

  return {
    trace,
    source: DEMO_SOURCE,
    panels: [{ id: 'A', kind: 'array', label: '数组 A（简单选择排序）', options: { bars: '1' } }],
  };
}
