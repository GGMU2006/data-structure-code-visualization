import { describe, expect, it } from 'vitest';
import type { Obj, Trace } from '@shared/trace';
import { createTraceView } from '@shared/trace';
import { runC } from '@engine/cinterp';
import type { PanelSpec } from '@shared/scene';
import { inferPanels } from '@/viz/inferPanels';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';

/**
 * S1-R09-F1：字符串容器识别必须来自可追溯的转换元数据 + 容器身份，
 * 不能把任意用户声明的 `<name>_size` 当类型证明。
 */

function run(source: string): Trace {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 4000, maxExecSteps: 200000, timeMs: 10000 },
  });
  if (trace.error) throw new Error(`夹具运行失败：${trace.error.message}`);
  return trace;
}

function panels(source: string): PanelSpec[] {
  return inferPanels(run(source));
}

function sceneOf(trace: Trace, spec: PanelSpec, index: number) {
  const step = trace.steps[index];
  const view = createTraceView(trace);
  return buildPanel({
    spec,
    step,
    index,
    objects: view.objectAt(index),
    focus: buildFocus(step),
    changes: { cells: new Map(), changedObjects: new Set(), readCells: new Map(), writeCells: new Map() },
  });
}

/** 找到最后一步仍能看到该变量引用的位置。 */
function lastStepWith(trace: Trace, variable: string): number {
  const index = trace.steps.findLastIndex((step) =>
    step.frames.some((frame) => frame.vars.some((item) => item.name === variable && item.val.k === 'ref')),
  );
  return index >= 0 ? index : trace.steps.length - 1;
}

function taggedObjects(trace: Trace): Obj[] {
  const objects = new Map<number, Obj>();
  for (const step of trace.steps) for (const obj of step.dirty) objects.set(obj.id, obj);
  return [...objects.values()].filter((obj) => obj.tag === 'stringVector');
}

describe('S1-R09 字符串容器识别', () => {
  it('普通 int[][] 配用户 a_size 仍是矩阵，不生成 strings 面板', () => {
    const trace = run(`#include <iostream>
using namespace std;
int main(){int a[2][2]={{1,2},{3,4}};int a_size=2;cout<<a[1][1];}`);
    const specs = inferPanels(trace);
    expect(specs.map((spec) => spec.kind)).not.toContain('strings');
    expect(specs.find((spec) => spec.id === 'a')?.kind).toBe('matrix');
    expect(taggedObjects(trace)).toHaveLength(0);
    expect(trace.output).toBe('4');
  });

  it('char[][] 配用户 a_size 仍是矩阵（仅补 char 判断不足以区分）', () => {
    const trace = run(`#include <iostream>
using namespace std;
int main(){char a[2][2]={{'a','b'},{'c','d'}};int a_size=2;cout<<a[1][1];}`);
    const specs = inferPanels(trace);
    expect(specs.map((spec) => spec.kind)).not.toContain('strings');
    expect(specs.find((spec) => spec.id === 'a')?.kind).toBe('matrix');
    expect(taggedObjects(trace)).toHaveLength(0);
    expect(trace.output).toBe('d');
  });

  it('真实 vector<string> 由转换元数据识别，逻辑长度按绑定身份解析', () => {
    const trace = run(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("x");a.push_back("");cout<<a.size();}`);
    const spec = inferPanels(trace).find((panel) => panel.id === 'a');
    expect(spec?.kind).toBe('strings');
    expect(spec?.options.sizeBindingId).toBeTruthy();
    const tagged = taggedObjects(trace);
    expect(tagged).toHaveLength(1);
    const scene = sceneOf(trace, spec!, lastStepWith(trace, 'a'));
    expect(scene.nodes.map((node) => node.label)).toEqual(['[0] x', '[1] ""']);
  });

  it('pop_back 后仍按逻辑长度隐藏旧槽', () => {
    const trace = run(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("x");a.push_back("y");a.pop_back();cout<<a.size();}`);
    const spec = inferPanels(trace).find((panel) => panel.id === 'a');
    expect(spec?.kind).toBe('strings');
    const scene = sceneOf(trace, spec!, lastStepWith(trace, 'a'));
    expect(scene.caption).toContain('1 个字符串');
    expect(scene.nodes.map((node) => node.label)).toEqual(['[0] x']);
  });

  it('跨作用域同名：只有真实字符串容器变 strings，同名的 int 矩阵保持矩阵', () => {
    const trace = run(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
void show(){int a[2][2]={{1,2},{3,4}};int a_size=2;cout<<a[1][1];}
int main(){vector<string> a;a.push_back("hello");show();cout<<a[0];}`);
    const specs = inferPanels(trace);
    const strings = specs.filter((spec) => spec.kind === 'strings');
    const matrices = specs.filter((spec) => spec.kind === 'matrix');
    expect(strings).toHaveLength(1);
    expect(matrices).toHaveLength(1);
    // 两个同名面板必须靠绑定身份区分，不能共用同一个 id
    expect(strings[0]!.id).not.toBe(matrices[0]!.id);
    expect(strings[0]!.variableName).toBe('a');
    expect(matrices[0]!.variableName).toBe('a');

    const stringScene = sceneOf(trace, strings[0]!, lastStepWith(trace, 'a'));
    expect(stringScene.nodes.map((node) => node.label)).toEqual(['[0] hello']);
    const matrixScene = sceneOf(trace, matrices[0]!, lastStepWith(trace, 'a'));
    expect(matrixScene.caption).toContain('a');
    expect(trace.output).toBe('4hello');
  });

  it('别的作用域声明同名 _size 不改变字符串容器的逻辑长度', () => {
    const trace = run(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
void noise(){int a_size=5;cout<<a_size;}
int main(){vector<string> a;a.push_back("x");a.push_back("y");noise();}`);
    const spec = inferPanels(trace).find((panel) => panel.id === 'a');
    expect(spec?.kind).toBe('strings');
    // 停在 noise() 内部：该帧里存在与容器无关的 a_size=5
    const noiseStep = trace.steps.findLastIndex((step) =>
      step.frames.some((frame) => frame.fn === 'noise' && frame.vars.some((variable) => variable.name === 'a_size')),
    );
    expect(noiseStep).toBeGreaterThanOrEqual(0);
    const scene = sceneOf(trace, spec!, noiseStep);
    expect(scene.caption).toContain('2 个字符串');
    expect(scene.nodes.map((node) => node.label)).toEqual(['[0] x', '[1] y']);
  });
});
