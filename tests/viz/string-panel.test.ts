import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { createTraceView } from '@shared/trace';

function run() {
  return runC({
    files: [{
      id: 'main.cpp',
      path: 'main.cpp',
      source: `#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("31");a.push_back("33");a.push_back("34");for(int i=0;i<a.size();i++)cout<<a[i];}`,
    }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 },
  });
}

describe('S1 字符串逻辑视图', () => {
  it('vector<string> 默认显示字符串内容，不显示字符槽矩阵', () => {
    const trace = run();
    const index = trace.steps.findLastIndex((step) => step.frames.some((frame) => frame.vars.some((variable) => variable.name === 'a' && variable.val.k === 'ref')));
    const view = createTraceView(trace);
    const step = trace.steps[index];
    const scene = buildPanel({
      spec: { id: 'a', kind: 'strings', label: 'a', options: {} },
      step,
      index,
      objects: view.objectAt(index),
      focus: buildFocus(step),
      changes: { cells: new Map(), changedObjects: new Set(), readCells: new Map(), writeCells: new Map() },
    });
    expect(scene.caption).toContain('3 个字符串');
    expect(scene.caption).toContain('最长 2 字符');
    expect(scene.nodes.map((node) => node.label)).toEqual(['[0] 31', '[1] 33', '[2] 34']);
  });

  it('长字符串按多行完整显示，不静默截断', () => {
    const cells = Array.from({ length: 100 }, () => ({ k: 'prim' as const, t: 'char', v: "'a'" }));
    const obj = { id: 9, ver: 1, kind: 'matrix' as const, type: 'char[1][100]', rows: [cells], alive: true };
    const step = {
      i: 0, file: 'main.cpp', line: 1, kind: 'line' as const,
      frames: [{ depth: 0, fn: 'main', file: 'main.cpp', line: 1, vars: [{ name: 's', val: { k: 'ref' as const, id: 9 }, scope: 'local' as const }] }],
      dirty: [obj], removed: [],
    };
    const scene = buildPanel({
      spec: { id: 's', kind: 'strings', label: 's', options: {} },
      step,
      index: 0,
      objects: new Map([[9, obj]]),
      focus: buildFocus(step),
      changes: { cells: new Map(), changedObjects: new Set(), readCells: new Map(), writeCells: new Map() },
    });
    const content = scene.nodes.map((node) => node.label.replace(/^\[\d+(?:\.\d+)?\]\s/, '')).join('');
    expect(content).toHaveLength(100);
    expect(scene.nodes.length).toBeGreaterThan(1);
  });
});
