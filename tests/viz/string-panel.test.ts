import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { runC } from '@engine/cinterp';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { SceneSvg } from '@/viz/SceneSvg';
import { createTraceView } from '@shared/trace';

function run(source: string) {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 },
  });
}

function sceneOf(source: string) {
  const trace = run(source);
  const index = trace.steps.findLastIndex((step) => step.frames.some((frame) => frame.vars.some((variable) => variable.name === 'a' && variable.val.k === 'ref')));
  const view = createTraceView(trace);
  const step = trace.steps[index];
  return buildPanel({
    spec: { id: 'a', kind: 'strings', label: 'a', options: {} },
    step,
    index,
    objects: view.objectAt(index),
    focus: buildFocus(step),
    changes: { cells: new Map(), changedObjects: new Set(), readCells: new Map(), writeCells: new Map() },
  });
}

describe('S1 字符串逻辑视图', () => {
  it('vector<string> 按逻辑 size 显示，保留空字符串并隐藏 pop 旧槽', () => {
    const threeEmpty = sceneOf(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a(3);cout<<a.size();}`);
    expect(threeEmpty.caption).toContain('3 个字符串');
    expect(threeEmpty.nodes.map((node) => node.label)).toEqual(['[0] ""', '[1] ""', '[2] ""']);

    const popped = sceneOf(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("x");a.push_back("y");a.pop_back();cout<<a.size();}`);
    expect(popped.caption).toContain('1 个字符串');
    expect(popped.nodes.map((node) => node.label)).toEqual(['[0] x']);

    const withEmpty = sceneOf(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("x");a.push_back("");cout<<a.size();}`);
    expect(withEmpty.caption).toContain('2 个字符串');
    expect(withEmpty.nodes.map((node) => node.label)).toEqual(['[0] x', '[1] ""']);
  });

  it('长字符串按多行完整显示，不静默截断', () => {
    const long = sceneOf(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");cout<<a[0].size();}`);
    const content = long.nodes.map((node) => node.label.replace(/^\[\d+(?:\.\d+)?\]\s/, '')).join('');
    expect(content).toHaveLength(63);
    const html = renderToStaticMarkup(createElement(SceneSvg, { scene: long }));
    const visible = html.replace(/<[^>]+>/g, '');
    expect(visible).not.toContain('…');
    expect((visible.match(/a/g) ?? []).length).toBeGreaterThanOrEqual(63);
  });
});
