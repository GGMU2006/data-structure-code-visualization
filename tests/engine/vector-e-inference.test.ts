import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { createTraceView } from '@shared/trace';
import type { Obj, Trace } from '@shared/trace';
import { inferPanels } from '@/viz/inferPanels';
import { buildArrayPanel } from '@/viz/panels/array';
import { buildFocus } from '@/viz/focus';
import { EMPTY_CHANGES } from '@/viz/changes';

const PREAMBLE = `#include <vector>
#include <iostream>
using namespace std;
`;

function run(source: string, limits: Record<string, number> = {}): Trace {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source: `${PREAMBLE}${source}` }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 8000, maxExecSteps: 200000, timeMs: 8000, ...limits },
  });
}

describe('E 变量身份、行视图与差分回放', () => {
  it('E-identity 同名块变量与不同调用使用稳定 bindingId', () => {
    const trace = run(`int main(){
  { vector<int> a{1}; a[0]++; }
  { vector<int> a{2}; a[0]++; }
}`);
    const vars = trace.steps.flatMap((step) => step.frames.flatMap((frame) => frame.vars)).filter((v) => v.name === 'a');
    const ids = new Set(vars.map((v) => v.bindingId));
    expect(ids.size).toBe(2);
    const panels = inferPanels(trace).filter((panel) => panel.label === 'a');
    expect(panels).toHaveLength(2);
    expect(new Set(panels.map((panel) => panel.id)).size).toBe(2);
  });

  it('E-identity 同名面板按 bindingId 渲染各自对象', () => {
    const trace = run(`int main(){
  vector<int> a{1};
  { vector<int> a{2}; a[0]++; cout<<a[0]; }
  a[0]++; cout<<a[0];
}`);
    const panels = inferPanels(trace).filter((panel) => panel.label === 'a');
    expect(panels.map((panel) => panel.objectId)).toEqual([1, 2]);
    const stepIndex = trace.steps.findLastIndex((step) => step.frames.some((frame) => frame.vars.filter((v) => v.name === 'a').length > 1));
    const step = trace.steps[stepIndex];
    const objects = createTraceView(trace).objectAt(stepIndex);
    const scenes = panels.map((spec) => buildArrayPanel({ step, objects, spec, index: stepIndex, focus: buildFocus(step), changes: EMPTY_CHANGES }));
    const values = scenes.map((scene) => scene.nodes.filter((node) => node.shape === 'cell').map((node) => node.label));
    expect(values).toEqual([['1'], ['3']]);
  });

  it('E-identity 引用共享对象与复制对象区分', () => {
    const trace = run(`int main(){
  vector<int> a{1};
  vector<int>& r=a;
  vector<int> b=a;
  r[0]=9;
}`);
    const finalIndex = trace.steps.findLastIndex((step) => step.frames.some((frame) => frame.vars.some((v) => v.name === 'a')));
    const frames = trace.steps[finalIndex].frames;
    const vars = frames.flatMap((frame) => frame.vars);
    const a = vars.find((v) => v.name === 'a');
    const r = vars.find((v) => v.name === 'r');
    const b = vars.find((v) => v.name === 'b');
    expect(a?.val.k).toBe('ref');
    expect(r?.val.k).toBe('ref');
    expect(b?.val.k).toBe('ref');
    expect(a?.val).toEqual(r?.val);
    expect(a?.val).not.toEqual(b?.val);
    expect(new Set([a?.bindingId, r?.bindingId, b?.bindingId]).size).toBe(3);
  });

  it('E-row-panel 不规则行自动矩阵面板读取真实行长度', () => {
    const trace = run(`int main(){
  vector<vector<int>> a;
  a.push_back(vector<int>());
  a.push_back(vector<int>(2,1));
  a.push_back(vector<int>(1,3));
}`);
    const panel = inferPanels(trace).find((item) => item.kind === 'matrix' && item.label === 'a');
    expect(panel).toBeDefined();
    const view = createTraceView(trace);
    const id = trace.steps.flatMap((step) => step.frames.flatMap((frame) => frame.vars)).find((v) => v.name === 'a')?.val;
    expect(id?.k).toBe('ref');
    let object: Obj | undefined;
    for (let index = trace.steps.length - 1; index >= 0; index -= 1) {
      object = view.objectAt(index).get((id as { id: number }).id);
      if (object) break;
    }
    expect(object?.rows?.map((row) => row.length)).toEqual([0, 2, 1]);
  });

  it('E-diff 随机跳步时 rowIds 与 rows 一致', () => {
    const trace = run(`int main(){
  vector<vector<int>> a;
  a.push_back(vector<int>(1,1));
  a[0].push_back(2);
  a.push_back(vector<int>(2,3));
  a[1][0]=9;
  a.clear();
}`);
    const view = createTraceView(trace);
    const id = trace.steps.flatMap((step) => step.frames.flatMap((frame) => frame.vars)).find((v) => v.name === 'a')?.val;
    expect(id?.k).toBe('ref');
    const objId = (id as { id: number }).id;
    for (let index = trace.steps.length - 1; index >= 0; index -= 2) {
      const object = view.objectAt(index).get(objId);
      if (!object?.rowIds) continue;
      for (const rowId of object.rowIds) {
        const row = view.objectAt(index).get(rowId);
        expect(row?.elems?.length).toBe(object.rows?.[object.rowIds.indexOf(rowId)]?.length);
      }
    }
  });

  it('E-old-trace 旧扁平 matrix 仍可读取 rows', () => {
    const trace = run(`int main(){ vector<vector<int>> a(2,vector<int>(2,1)); }`);
    const legacy = structuredClone(trace);
    for (const step of legacy.steps) {
      for (const obj of step.dirty) {
        if (obj.kind === 'matrix' && obj.rowIds) {
          delete obj.rowIds;
          obj.rows = [
            [{ k: 'prim', t: 'int', v: '7' }, { k: 'prim', t: 'int', v: '8' }],
            [{ k: 'prim', t: 'int', v: '9' }, { k: 'prim', t: 'int', v: '0' }],
          ];
        }
      }
    }
    const objectId = trace.steps
      .flatMap((step) => step.frames.flatMap((frame) => frame.vars))
      .find((v) => v.name === 'a')?.val;
    expect(objectId?.k).toBe('ref');
    const view = createTraceView(legacy);
    let object: Obj | undefined;
    for (let index = legacy.steps.length - 1; index >= 0; index -= 1) {
      object = view.objectAt(index).get((objectId as { id: number }).id);
      if (object) break;
    }
    expect(object?.rows?.[0][0]).toMatchObject({ v: '7' });
  });

  it('E-performance 固定样例记录体积与跳步响应', () => {
    const source = `int main(){
  int n=20;
  vector<vector<int>> a(n,vector<int>(n,0));
  for(int i=0;i<n;i++) for(int j=0;j<n;j++) a[i][j]=i+j;
  cout<<a[19][19];
}`;
    const started = performance.now();
    const full = run(source);
    const fullMs = performance.now() - started;
    const fullBytes = Buffer.byteLength(JSON.stringify(full), 'utf8');
    const truncated = run(source, { maxTraceBytes: 256 * 1024 });
    expect(full.error, full.error?.message).toBeUndefined();
    expect(truncated.error, truncated.error?.message).toBeUndefined();
    expect(full.output).toBe('38');
    expect(truncated.output).toBe('38');
    expect(full.meta.completed).toBe(true);
    expect(truncated.meta.completed).toBe(true);
    expect(full.steps.length).toBeGreaterThan(truncated.steps.length);
    expect(truncated.meta.truncated).toBe(true);

    const view = createTraceView(full);
    const firstStart = performance.now();
    view.objectAt(0);
    const firstFrameMs = performance.now() - firstStart;
    const seekStart = performance.now();
    for (let i = full.steps.length - 1; i >= 0; i -= 7) view.objectAt(i);
    const seekMs = performance.now() - seekStart;
    expect(fullBytes).toBeGreaterThan(0);
    expect(fullMs).toBeLessThan(15000);
    expect(seekMs).toBeLessThan(15000);
    console.log(JSON.stringify({ fullMs: Math.round(fullMs), fullBytes, steps: full.steps.length, truncatedSteps: truncated.steps.length, firstFrameMs: Math.round(firstFrameMs), seekMs: Math.round(seekMs) }));
  });
});
