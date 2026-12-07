/**
 * S2-06 回放与检查点证据（第一批）。
 *
 * 覆盖：
 * - 跨检查点回放（63/64/65、127/128/129）：每步记录计数、代码行文本与面板；
 * - 关键帧远跳与回退（跳过映射到同一可见步的 raw 帧）；
 * - 截断轨迹：录制到 5000 步上限后，跨检查点前进/后退、末步与中段来回跳不崩、面板与计数一致。
 *
 * 运行：pnpm build && node scripts/s2-06-shots.mjs
 */

import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electronBinary = require('electron');
const outDir = path.join(root, 'docs');
const { workDir, profileDir } = makeRunDirs('s2-06');

/** 多行循环：让不同步落在不同源码行（while 条件 / 赋值 / 自增）。 */
const stepsProgram = `int a[8];
int main(){
  int i = 0;
  while (i < 400) {
    a[i % 8] = i;
    i = i + 1;
  }
  return 0;
}`;

/** 20000 次循环：会撞上 maxTraceSteps=5000 的截断上限。 */
/** 数组创建/修改/离开作用域：验证对象生命周期与容器值逐帧变化。 */
const lifecycleProgram = `int a[4];
int main(){
  a[0] = 1;
  a[1] = 2;
  a[2] = 3;
  a[3] = 4;
  a[1] = 9;
  return 0;
}`;

const truncatedProgram = `int a[8];
int main(){
  for (int i = 0; i < 20000; i++) { a[i % 8] = i; }
  return 0;
}`;

/** 删除后重建：vector 先 push 三个元素，pop_back 删除末尾，再 push 新元素。 */
const recreateProgram = `#include <vector>
using namespace std;
vector<int> v;
int main(){
  v.push_back(1);
  v.push_back(2);
  v.push_back(3);
  v.pop_back();
  v.push_back(9);
  return 0;
}`;

/** 对象级删除后重建：节点 delete 后再 new，验证对象消失与重新出现。 */
/** 多维数组：子行清空（外层仍在）→ 外层清空（整体消失）。 */
const multiDimProgram = `#include <vector>
using namespace std;
vector<vector<int>> g;
int main(){
  g.resize(3);
  g[0].push_back(1);
  g[0].push_back(2);
  g[1].push_back(3);
  g[0].clear();
  g.clear();
  return 0;
}`;

/** 树：删左右子节点后再删根，验证树逐层变空。 */
/** 逐步 stdout：每行打印一个词，验证输出随步增长且归属当前步。 */
const stdoutProgram = `#include <iostream>
using namespace std;
int main(){
  cout << "alpha" << endl;
  cout << "beta" << endl;
  cout << "gamma" << endl;
  return 0;
}`;

const treeEmptyProgram = `struct Node { int v; Node* left; Node* right; };
Node* root;
int main(){
  root = new Node();
  root->v = 1;
  root->left = new Node();
  root->left->v = 2;
  root->right = new Node();
  root->right->v = 3;
  delete root->left;
  root->left = 0;
  delete root->right;
  root->right = 0;
  delete root;
  root = 0;
  return 0;
}`;

const nodeRecreateProgram = `struct Node { int v; Node* next; };
Node* head;
int main(){
  head = new Node();
  head->v = 1;
  head->next = new Node();
  head->next->v = 2;
  delete head->next;
  head->next = 0;
  head->next = new Node();
  head->next->v = 9;
  return 0;
}`;

const CASES = [
  {
    file: 's2-06-steps-checkpoints.png',
    label: 'S2-06 跨检查点回放（63/64、127/128）',
    flow: 'checkpoints',
    project: { name: 'S2-06 检查点回放', source: stepsProgram },
  },
  {
    file: 's2-06-far-jump.png',
    label: 'S2-06 关键帧远跳与回退',
    flow: 'farJump',
    project: { name: 'S2-06 关键帧远跳', source: stepsProgram },
  },
  {
    file: 's2-06-truncated.png',
    label: 'S2-06 截断轨迹回放',
    flow: 'truncated',
    project: { name: 'S2-06 截断回放', source: truncatedProgram },
  },
  {
    file: 's2-06-object-lifecycle.png',
    label: 'S2-06 对象创建/修改/离开作用域',
    flow: 'lifecycle',
    project: { name: 'S2-06 对象生命周期', source: lifecycleProgram },
  },
  {
    file: 's2-06-delete-recreate.png',
    label: 'S2-06 删除后重建（pop_back + push_back）',
    flow: 'deleteRecreate',
    project: { name: 'S2-06 删除重建', source: recreateProgram },
  },
  {
    file: 's2-06-object-recreate.png',
    label: 'S2-06 对象级删除后重建（delete + new）',
    flow: 'scanFrames',
    project: { name: 'S2-06 对象重建', source: nodeRecreateProgram },
  },

  {
    file: 's2-06-multidim-clear.png',
    label: 'S2-06 多维数组子行/外层清空',
    flow: 'multiClear',
    project: { name: 'S2-06 多维清空', source: multiDimProgram },
  },
  {
    file: 's2-06-tree-empty.png',
    label: 'S2-06 树逐层变空',
    flow: 'treeEmpty',
    project: { name: 'S2-06 树变空', source: treeEmptyProgram },
  },
  {
    file: 's2-06-stdout-steps.png',
    label: 'S2-06 逐步 stdout 归属',
    flow: 'stdoutSteps',
    project: { name: 'S2-06 逐步输出', source: stdoutProgram },
  },
  {
    file: 's2-06-storyboard.png',
    label: 'S2-06 分镜高亮归属',
    flow: 'storyboard',
    query: 'route=algorithm&id=graph/adj-matrix',
    click: '运行',
    storage: { 'codeverse:algo-input:graph/adj-matrix': '4 3\n0 1 1\n1 2 1\n0 2 1' },
  },
];
const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 25000, interval = 150) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};
const clickByTitle = (prefix) => {
  const button = qa('button').find((item) => (item.getAttribute('title') ?? '').startsWith(prefix));
  if (!button) return false;
  button.click();
  return true;
};
const counter = () => q('.playerbar__counter')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';
const indexOfCounter = (text) => {
  const match = String(text ?? '').match(/^(\\d+)/);
  return match ? Number(match[1]) : NaN;
};
const totalOf = () => {
  const match = counter().match(/\\/\\s*(\\d+)$/);
  return match ? Number(match[1]) : NaN;
};
const codeLine = () => q('.playerbar__line')?.textContent?.trim() ?? '';
const chips = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
const panels = () =>
  qa('.viz-card').map((node) => ({
    title: node.querySelector('.viz-card__title')?.textContent?.trim() ?? '',
    body: node.querySelector('.viz-card__body')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
  }));
const lineNo = () => {
  const match = codeLine().match(/L(\\d+)/);
  return match ? Number(match[1]) : NaN;
};
const lineText = () => {
  const n = lineNo();
  const lines = String(config.source ?? '').split('\\n');
  return Number.isFinite(n) && n > 0 ? (lines[n - 1] ?? '').trim() : '';
};
const snapshot = () => ({
  counter: counter(),
  line: codeLine(),
  lineNo: lineNo(),
  lineText: lineText(),
  panels: panels(),
});
const seek = async (index) => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(range, String(index));
  range.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(400);
  return true;
};

const run = async () => {
  await wait(900);
  await waitFor(() => Boolean(q('.playerbar__counter')), 30000);
  await wait(900);
  record.total = totalOf();
  log('播放条就绪', { counter: counter(), total: record.total, chips: chips() });

  if (config.flow === 'checkpoints') {
    const marks = [63, 64, 65, 127, 128, 129];
    const first = {};
    for (const mark of marks) {
      if (mark > record.total - 1) continue;
      await seek(mark);
      first[mark] = snapshot();
      log('跳到第 ' + mark + ' 步', {
        counter: first[mark].counter,
        line: first[mark].line,
        lineText: first[mark].lineText,
        panels: first[mark].panels.length,
      });
    }
    record.marks = first;
    if (first[64]) {
      await seek(199);
      await seek(64);
      record.revisit64 = { first: first[64], again: snapshot() };
    }
    if (first[128]) {
      await seek(10);
      await seek(128);
      record.revisit128 = { first: first[128], again: snapshot() };
    }
    if (first[127]) {
      await seek(127);
      const forward = [counter()];
      for (let i = 0; i < 3; i += 1) {
        clickByTitle('下一步');
        await wait(250);
        forward.push(counter());
      }
      record.forward = forward;
      log('127 起连点下一步', { forward });
    }
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const fwd = (record.forward ?? []).map(indexOfCounter);
    record.status =
      record.total >= 130 &&
      Boolean(first[63]) &&
      Boolean(first[64]) &&
      Boolean(first[65]) &&
      Boolean(first[127]) &&
      Boolean(first[128]) &&
      Boolean(first[129]) &&
      marks.every((mark) => !first[mark] || (first[mark].panels.length > 0 && first[mark].lineText !== '')) &&
      new Set(marks.filter((mark) => first[mark]).map((mark) => first[mark].lineNo)).size >= 2 &&
      same(record.revisit64.first, record.revisit64.again) &&
      same(record.revisit128.first, record.revisit128.again) &&
      fwd.length === 4 &&
      fwd.every((value, i) => i === 0 || value === fwd[i - 1] + 1)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'farJump') {
    await seek(0);
    record.start = snapshot();
    const jumps = [];
    for (let i = 0; i < 6; i += 1) {
      clickByTitle('下一个关键帧');
      await wait(400);
      jumps.push(snapshot());
    }
    record.jumps = jumps.map((item) => ({ counter: item.counter, line: item.line }));
    const back = clickByTitle('上一步');
    await wait(350);
    record.back = { clicked: back, snapshot: snapshot(), index: indexOfCounter(counter()) };
    record.keyframeTicks = qa('.playerbar__tick').length;
    log('关键帧远跳', { start: record.start.counter, jumps: record.jumps, keyframeTicks: record.keyframeTicks });
    const indices = [indexOfCounter(record.start.counter), ...jumps.map((item) => indexOfCounter(item.counter))];
    const distances = indices.slice(1).map((value, i) => value - indices[i]);
    record.distances = distances;
    // 连线两次点关键帧可能落在同一个可见步（关键帧映射到同一可见下标），不当作失败，
    // 只要求：至少一次真正远跳（>3 步）、整体不回退、最后能上一步回退。
    record.status =
      jumps.length === 6 &&
      distances.some((value) => value > 3) &&
      indices.every((value, i) => i === 0 || value >= indices[i - 1]) &&
      record.back.clicked &&
      record.back.index === indices[indices.length - 1] - 1
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'stdoutSteps') {
    const frames = [];
    const limit = Math.min(record.total, 80);
    for (let i = 0; i < limit; i += 1) {
      await seek(i);
      const snap = snapshot();
      frames.push({
        index: i,
        lineText: snap.lineText,
        console: (q('.editor-console pre')?.textContent ?? '').trim(),
        panels: snap.panels,
      });
    }
    record.frames = frames;
    const outputs = frames.map((frame) => frame.console);
    record.distinctOutputs = [...new Set(outputs)];
    const alpha = frames.findIndex((frame) => frame.console.includes('alpha'));
    const beta = frames.findIndex((frame, i) => i > alpha && alpha >= 0 && frame.console.includes('beta'));
    const gamma = frames.findIndex((frame, i) => i > beta && beta >= 0 && frame.console.includes('gamma'));
    record.marks = {
      alpha: alpha >= 0 ? frames[alpha] : null,
      beta: beta >= 0 ? frames[beta] : null,
      gamma: gamma >= 0 ? frames[gamma] : null,
    };
    log('逐步 stdout 扫描', { alpha, beta, gamma, distinctOutputs: record.distinctOutputs.length });
    record.status = alpha >= 0 && beta > alpha && gamma > beta ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'storyboard') {
    if (config.click) {
      await waitFor(() => qa('button').some((item) => item.textContent.trim() === config.click), 15000);
      const runButton = qa('button').find((item) => item.textContent.trim() === config.click);
      if (runButton) runButton.click();
    }
    await waitFor(() => Boolean(q('.playerbar__counter')), 30000);
    await wait(800);
    const beats = () => qa('.player__storyboard-beat');
    const activeIndex = () => beats().findIndex((item) => item.classList.contains('is-active'));
    const count = beats().length;
    const start = { counter: counter(), active: activeIndex() };
    const target = count - 1;
    const beatButton = beats()[target];
    if (beatButton) beatButton.click();
    await wait(500);
    const afterClick = { counter: counter(), active: activeIndex() };
    clickByTitle('下一步');
    await wait(300);
    const afterNext = { counter: counter(), active: activeIndex() };
    clickByTitle('上一步');
    await wait(300);
    const afterPrev = { counter: counter(), active: activeIndex() };
    // 中间边界：逐个点击 0、中位、倒数第二、最后，验证高亮归属与计数
    const sweep = [];
    const sweepTargets = [0, Math.floor(count / 2), Math.max(0, count - 2), count - 1];
    for (const index of [...new Set(sweepTargets)]) {
      const button = beats()[index];
      if (!button) continue;
      button.click();
      await wait(350);
      sweep.push({ index, counter: counter(), active: activeIndex() });
    }
    record.storyboardSweep = sweep;
    record.storyboard = { count, start, afterClick, afterNext, afterPrev };
    log('分镜高亮', record.storyboard);
    record.status =
      count >= 3 &&
      afterClick.active === target &&
      indexOfCounter(afterClick.counter) > indexOfCounter(start.counter) &&
      afterNext.active >= 0 &&
      afterPrev.active >= 0 &&
      record.storyboardSweep.length >= 3 &&
      record.storyboardSweep.every((item) => item.active === item.index)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'multiClear') {
    const frames = [];
    const limit = Math.min(record.total, 120);
    for (let i = 0; i < limit; i += 1) {
      await seek(i);
      const snap = snapshot();
      frames.push({ index: i, lineText: snap.lineText, body: snap.panels.map((panel) => panel.body).join(' | ') });
    }
    record.frames = frames;
    const rows = frames.findIndex((frame) => frame.body.includes('3—2'));
    const childCleared = frames.findIndex((frame, i) => i > rows && rows >= 0 && /^00—/.test(frame.body));
    const outerCleared = frames.findIndex((frame, i) => i > childCleared && childCleared >= 0 && frame.body.includes('g · 0 行'));
    const undeclared = frames.findIndex((frame, i) => i > outerCleared && outerCleared >= 0 && frame.body.includes('尚未声明'));
    record.marks = {
      rows: rows >= 0 ? frames[rows] : null,
      childCleared: childCleared >= 0 ? frames[childCleared] : null,
      outerCleared: outerCleared >= 0 ? frames[outerCleared] : null,
      undeclared: undeclared >= 0 ? frames[undeclared] : null,
    };
    log('多维数组清空扫描', { rows, childCleared, outerCleared, undeclared });
    record.status =
      rows >= 0 && childCleared > rows && outerCleared > childCleared && undeclared > outerCleared
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'treeEmpty') {
    const frames = [];
    const limit = Math.min(record.total, 160);
    for (let i = 0; i < limit; i += 1) {
      await seek(i);
      const snap = snapshot();
      frames.push({ index: i, lineText: snap.lineText, body: snap.panels.map((panel) => panel.body).join(' | ') });
    }
    record.frames = frames;
    const both = frames.findIndex((frame) => frame.body.includes('LL') && frame.body.includes('RR'));
    const leftGone = frames.findIndex((frame, i) => i > both && both >= 0 && !frame.body.includes('LL') && frame.body.includes('RR'));
    const rightGone = frames.findIndex((frame, i) => i > leftGone && leftGone >= 0 && !frame.body.includes('RR') && frame.body.includes('1node'));
    const empty = frames.findIndex((frame, i) => i > rightGone && rightGone >= 0 && frame.body.includes('暂无数据'));
    record.marks = {
      both: both >= 0 ? frames[both] : null,
      leftGone: leftGone >= 0 ? frames[leftGone] : null,
      rightGone: rightGone >= 0 ? frames[rightGone] : null,
      empty: empty >= 0 ? frames[empty] : null,
    };
    log('树变空扫描', { both, leftGone, rightGone, empty });
    record.status =
      both >= 0 && leftGone > both && rightGone > leftGone && empty > rightGone ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'scanFrames') {
    const frames = [];
    const limit = Math.min(record.total, 120);
    for (let i = 0; i < limit; i += 1) {
      await seek(i);
      const snap = snapshot();
      frames.push({
        index: i,
        counter: snap.counter,
        lineText: snap.lineText,
        body: snap.panels.map((panel) => panel.body).join(' | '),
      });
    }
    record.frames = frames;
    record.chips = chips();
    const twoNodes = frames.findIndex((frame) => frame.body.includes('Node2'));
    const deleted = frames.findIndex(
      (frame, i) => i > twoNodes && twoNodes >= 0 && !frame.body.includes('Node2') && frame.body.includes('Node'),
    );
    const recreated = frames.findIndex((frame, i) => i > deleted && deleted >= 0 && frame.body.includes('Node0'));
    const valued = frames.findIndex((frame, i) => i > recreated && recreated >= 0 && frame.body.includes('Node9'));
    const cleared = frames.findIndex((frame, i) => i > valued && valued >= 0 && /暂无数据/.test(frame.body));
    record.marks = {
      twoNodes: twoNodes >= 0 ? frames[twoNodes] : null,
      deleted: deleted >= 0 ? frames[deleted] : null,
      recreated: recreated >= 0 ? frames[recreated] : null,
      valued: valued >= 0 ? frames[valued] : null,
      cleared: cleared >= 0 ? frames[cleared] : null,
    };
    log('对象级删除/重建扫描', { twoNodes, deleted, recreated, valued, cleared });
    record.status =
      twoNodes >= 0 && deleted > twoNodes && recreated > deleted && valued > recreated && cleared > valued
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'deleteRecreate') {
    const frames = [];
    const limit = Math.min(record.total, 120);
    for (let i = 0; i < limit; i += 1) {
      await seek(i);
      const snap = snapshot();
      frames.push({ index: i, counter: snap.counter, lineText: snap.lineText, body: snap.panels.map((panel) => panel.body).join(' | ') });
    }
    record.rawFrames = frames;
    record.frames = frames.filter((frame, i) => i === 0 || frame.body !== frames[i - 1].body);
    const values = (frame) => {
      const scene = String(frame.body).split('|')[0];
      const pairs = scene.replace(/\D/g, '').match(/../g) ?? [];
      return pairs.map((pair) => pair[0]).join('');
    };
    const created = frames.findIndex((frame) => values(frame) === '123');
    const deleted = frames.findIndex((frame, i) => i > created && created >= 0 && values(frame) === '12');
    const recreated = frames.findIndex((frame, i) => i > deleted && deleted >= 0 && values(frame) === '129');
    record.marks = {
      beforePop: created >= 0 ? frames[created] : null,
      afterPop: deleted >= 0 ? frames[deleted] : null,
      afterPush: recreated >= 0 ? frames[recreated] : null,
    };
    log('删除后重建扫描', { beforePop: created, afterPop: deleted, afterPush: recreated, frames: frames.length });
    record.status =
      created >= 0 &&
      deleted > created &&
      recreated > deleted &&
      values(frames[created]) === '123' &&
      values(frames[deleted]) === '12' &&
      values(frames[recreated]) === '129'
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'lifecycle') {
    const frames = [];
    const rawFrames = [];
    const limit = Math.min(record.total, 120);
    for (let i = 0; i < limit; i += 1) {
      await seek(i);
      const snap = snapshot();
      const body = snap.panels.map((panel) => panel.body).join(' | ');
      rawFrames.push({ index: i, lineText: snap.lineText, body });
      if (frames.length === 0 || frames[frames.length - 1].body !== body) {
        frames.push({ index: i, counter: snap.counter, lineText: snap.lineText, body });
      }
    }
    record.frames = frames.slice(0, 30);
    record.rawFrames = rawFrames;
    record.distinctFrames = frames.length;
    const init = frames.findIndex((frame) => /1/.test(frame.body) && /2/.test(frame.body) && /3/.test(frame.body) && /4/.test(frame.body));
    const modified = frames.findIndex((frame, i) => i > init && init >= 0 && /9/.test(frame.body));
    await seek(record.total - 1);
    record.last = snapshot();
    log('对象生命周期扫描', { distinctFrames: frames.length, initFrame: init, modifiedFrame: modified });
    const lastBody = record.last.panels.map((panel) => panel.body).join(' | ');
    record.cleared = /暂无数据/.test(lastBody);
    record.status = init >= 0 && modified > init && frames.length >= 3 && record.cleared ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'truncated') {
    record.chips = chips();
    const last = record.total - 1;
    const marks = [63, 64, 65, 127, 128];
    const first = {};
    for (const mark of marks) {
      if (mark > last) continue;
      await seek(mark);
      first[mark] = snapshot();
      log('截断轨迹跳到第 ' + mark + ' 步', {
        counter: first[mark].counter,
        line: first[mark].line,
        lineText: first[mark].lineText,
        panels: first[mark].panels.length,
      });
    }
    record.marks = first;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // 跨检查点前进：127 起连点三次下一步
    await seek(127);
    const forward = [counter()];
    for (let i = 0; i < 3; i += 1) {
      clickByTitle('下一步');
      await wait(250);
      forward.push(counter());
    }
    record.forward = forward;
    // 重访 64：与首次快照一致
    await seek(200);
    await seek(64);
    record.revisit64 = { first: first[64], again: snapshot() };
    // 末步/中段来回跳
    const midIndex = Math.min(100, Math.max(1, Math.floor(last / 2)));
    await seek(last);
    record.last = snapshot();
    await seek(midIndex);
    record.mid = snapshot();
    await seek(last);
    record.lastAgain = snapshot();
    await seek(10);
    await seek(midIndex);
    record.midAgain = snapshot();
    // 截断轨迹的关键帧远跳：从开头连点 6 次「下一个关键帧」，再回退一次
    record.keyframeTicks = qa('.playerbar__tick').length;
    await seek(0);
    const jumps = [counter()];
    for (let i = 0; i < 6; i += 1) {
      clickByTitle('下一个关键帧');
      await wait(300);
      jumps.push(counter());
    }
    const jumpIndices = jumps.map((item) => indexOfCounter(item));
    record.keyframeJumps = jumps;
    record.keyframeDistances = jumpIndices.slice(1).map((value, i) => value - jumpIndices[i]);
    clickByTitle('上一个关键帧');
    await wait(300);
    record.keyframePrev = counter();
    if (record.keyframeDistances.length && record.keyframeDistances.reduce((a, b) => a + b, 0) === 0) {
      // 没有任何位移说明关键帧跳转在截断轨迹上失效，单独记录
      record.keyframeStuck = true;
    }
    log('截断轨迹关键帧跳转', {
      ticks: record.keyframeTicks,
      jumps: record.keyframeJumps,
      distances: record.keyframeDistances,
      prev: record.keyframePrev,
    });
    log('截断轨迹来回跳', { total: record.total, last: record.last.counter, mid: record.mid.counter });
    const fwd = forward.map((item) => indexOfCounter(item));
    record.status =
      record.total > 130 &&
      record.total <= 5000 &&
      record.chips.some((item) => /截断/.test(item)) &&
      Boolean(first[63]) &&
      Boolean(first[64]) &&
      Boolean(first[65]) &&
      Boolean(first[127]) &&
      Boolean(first[128]) &&
      record.mid.panels.length > 0 &&
      marks.every((mark) => !first[mark] || (first[mark].panels.length > 0 && first[mark].lineText !== '')) &&
      fwd.length === 4 &&
      fwd.every((value, i) => i === 0 || value === fwd[i - 1] + 1) &&
      same(record.revisit64.first, record.revisit64.again) &&
      same(record.last, record.lastAgain) &&
      same(record.mid, record.midAgain) &&
      (record.keyframeTicks ?? 0) > 0 &&
      (record.keyframeDistances ?? []).some((value) => value > 3) &&
      (record.keyframeDistances ?? []).every((value) => value >= 0) &&
      indexOfCounter(record.keyframePrev) < indexOfCounter(record.keyframeJumps[record.keyframeJumps.length - 1])
        ? 'ok'
        : 'missing';
    return record;
  }

  record.status = 'missing';
  return record;
};

return run();
`;

function storagePayload(testCase) {
  if (!testCase.project) {
    return { storage: { 'codeverse:guide-seen': '1', ...(testCase.storage ?? {}) }, query: testCase.query };
  }
  const project = {
    name: testCase.project.name,
    language: 'cpp',
    entryId: 'main.cpp',
    files: [{ id: 'main.cpp', path: 'main.cpp', source: testCase.project.source }],
    stdin: '',
  };
  const base = {
    'codeverse:project': JSON.stringify({
      state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
      version: 2,
    }),
    'codeverse:guide-seen': '1',
    'codeverse:editor-guide-v1': 'done',
  };
  return {
    storage: testCase.storage ? { ...base, ...testCase.storage } : base,
    query: testCase.query ?? 'route=editor&autorun=1',
  };
}

let failures = 0;
const results = [];
const only = process.env.S2_06_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  const payload = storagePayload(testCase);
  fs.writeFileSync(payloadPath, JSON.stringify(payload, null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(
    scriptPath,
    RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, { flow: testCase.flow, source: testCase.project?.source ?? '', click: testCase.click ?? null }),
  );
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  console.log(`[s2-06] ${testCase.file}`);
  const result = spawnSync(
    electronBinary,
    [
      '.',
      '--smoke',
      `--smoke-out=${out}`,
      '--smoke-wait=2200',
      `--user-data-dir=${profileDir}`,
      `--smoke-query=${payload.query}`,
      `--smoke-project=${payloadPath}`,
      `--smoke-script=${scriptPath}`,
    ],
    { cwd: root, stdio: 'inherit', env, timeout: 240000 },
  );
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s2-06] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-06] 未达到预期: ${testCase.file} (${JSON.stringify(record?.jumps ?? record?.last ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-06-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      total: item.record.total ?? null,
      keyframeTicks: item.record.keyframeTicks ?? null,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-06] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-06] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-06] 全部 ${results.length} 张完成 → docs/`);
