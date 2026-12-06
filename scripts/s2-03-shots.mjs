/**
 * S2-03 绑定配置与三入口的编辑器部分证据。
 *
 * 覆盖：
 * - 手动绑定表单：变量 / 类型 / 表示法（邻接矩阵/边表）/ 节点数 / 方向 / u·v·w 字段；
 * - 保存后按配置解析：边表 → 4 点 4 边的带权图；
 * - 绑定失败不沿用旧图：配置成矩阵但对象是结构体数组 → 错误卡片，没有场景图。
 *
 * 运行：pnpm build && node scripts/s2-03-shots.mjs
 */

import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electronBinary = require('electron');
const outDir = path.join(root, 'docs');
const { workDir, profileDir } = makeRunDirs('s2-03');

const edgeProgram = `#include <iostream>
using namespace std;
struct Edge { int u; int v; int w; };
int main(){
  Edge edges[4];
  edges[0].u = 0; edges[0].v = 1; edges[0].w = 5;
  edges[1].u = 1; edges[1].v = 2; edges[1].w = 7;
  edges[2].u = 2; edges[2].v = 3; edges[2].w = 9;
  edges[3].u = 3; edges[3].v = 0; edges[3].w = 11;
  cout << edges[0].w + edges[3].w << endl;
}`;
/** main 与 pick 各有一个同名 root，指向不同对象：验证按候选身份保存（b 系列）。 */
const shadowRootProgram = `#include <iostream>
#include <cstdlib>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int pick(Node *root){ return root->val; }
int main(){
  Node *root = (Node*)malloc(sizeof(Node)); root->val = 1;
  Node *l = (Node*)malloc(sizeof(Node)); l->val = 2; l->left = NULL; l->right = NULL;
  Node *r = (Node*)malloc(sizeof(Node)); r->val = 3; r->left = NULL; r->right = NULL;
  root->left = l; root->right = r;
  Node *other = (Node*)malloc(sizeof(Node)); other->val = 9; other->left = NULL; other->right = NULL;
  cout << pick(other) << endl;
}`;
/** 5 点环的邻居表：每行恰好两个邻居，无填充位，用于邻接表绑定证据。 */
const adjListProgram = `#include <iostream>
using namespace std;
int main(){
  int adj[5][2];
  adj[0][0] = 1; adj[0][1] = 4;
  adj[1][0] = 0; adj[1][1] = 2;
  adj[2][0] = 1; adj[2][1] = 3;
  adj[3][0] = 2; adj[3][1] = 4;
  adj[4][0] = 3; adj[4][1] = 0;
  cout << adj[0][0] << endl;
}`;

const CASES = [
  {
    file: 's2-03-edge-list.png',
    label: 'S2-03 手动绑定：边表 + u/v/w 字段',
    query: 'route=editor&autorun=1',
    flow: 'edgeList',
    project: { name: 'S2-03 边表绑定', source: edgeProgram },
  },
  {
    file: 's2-03-binding-fail.png',
    label: 'S2-03 绑定失败不沿用旧图',
    query: 'route=editor&autorun=1',
    flow: 'bindingFail',
    project: { name: 'S2-03 绑定失败', source: edgeProgram },
  },
  {
    file: 's2-03-binding-identity.png',
    label: 'S2-03 同名跨帧按身份绑定（选第二个 root）',
    query: 'route=editor&autorun=1',
    flow: 'identity',
    project: { name: 'S2-03 同名身份', source: shadowRootProgram },
  },
  {
    file: 's2-03-adj-list.png',
    label: 'S2-03 手动绑定：邻接表邻居行',
    query: 'route=editor&autorun=1',
    flow: 'adjList',
    project: { name: 'S2-03 邻接表', source: adjListProgram },
  },
  {
    file: 's2-03-old-config-ambiguous.png',
    label: 'S2-03 旧配置无身份 + 同名多候选：打开表单不预选',
    query: 'route=editor&autorun=1',
    flow: 'oldConfigAmbiguous',
    project: { name: 'S2-03 旧配置同名', source: shadowRootProgram },
    storage: { 'codeverse:binding:S2-03 旧配置同名:main.cpp': JSON.stringify({ kind: 'tree', variable: 'root' }) },
  },
  {
    file: 's2-03-binding-clear.png',
    label: 'S2-03 清除配置后表单选择跟随重置',
    query: 'route=editor&autorun=1',
    flow: 'bindingClear',
    project: { name: 'S2-03 清除配置', source: shadowRootProgram },
    storage: { 'codeverse:binding:S2-03 清除配置:main.cpp': JSON.stringify({ kind: 'tree', variable: 'root', variableBindingId: 'b1', leftField: 'left', rightField: 'right' }) },
  },
  {
    file: 's2-03-binding-switch.png',
    label: 'S2-03 换工程后表单选择跟随新配置',
    query: 'route=editor&autorun=1',
    flow: 'bindingSwitch',
    project: { name: 'S2-03 切换工程', source: shadowRootProgram },
    storage: {
      'codeverse:binding:S2-03 切换工程:main.cpp': JSON.stringify({ kind: 'tree', variable: 'root', variableBindingId: 'b1', leftField: 'left', rightField: 'right' }),
      'codeverse:binding:C++：iostream 冒泡排序:main.cpp': JSON.stringify({ kind: 'graph', variable: 'A', representation: 'matrix' }),
    },
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 15000, interval = 200) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};
const clickButton = (pattern) => {
  const button = qa('button').find((item) => pattern.test(item.textContent.trim()));
  if (!button) return false;
  button.click();
  return true;
};
const bindings = () => q('.binding-evidence')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';
const savedConfig = () => {
  const key = 'codeverse:binding:' + config.projectName + ':main.cpp';
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
};
const setSelect = (selector, value) => {
  const el = q(selector);
  if (!el) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
};
const seek = async (index) => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(range, String(index));
  range.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(300);
  return true;
};

/** 找到满足当前流程的帧：边表用例要 edges；同名用例要两个 root 候选 */
const seekToCase = async () => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return -1;
  const max = Number(range.max);
  for (let candidate = max; candidate >= 0; candidate -= 1) {
    await seek(candidate);
    await wait(200);
    const options = Array.from(qa('select[aria-label="选择绑定变量"] option')).map((item) => item.value);
    const twoRoots = options.filter((value) => value.startsWith('root#')).length >= 2;
    const wanted = config.flow === 'identity' || config.flow === 'oldConfigAmbiguous' || config.flow === 'bindingClear' || config.flow === 'bindingSwitch'
      ? twoRoots
      : config.flow === 'adjList'
        ? options.some((value) => value.startsWith('adj#'))
        : options.some((value) => value.startsWith('edges#') || value === 'edges');
    if (wanted) return candidate;
  }
  return -1;
};

const run = async () => {
  await wait(800);
  await waitFor(() => Boolean(q('.binding-form')), 20000);
  const form = q('.binding-form');
  if (!form) {
    log('没有手动绑定表单');
    record.status = 'missing';
    return record;
  }
  form.open = true;
  await wait(300);
  const at = await seekToCase();
  record.candidateStep = at;
  record.candidates = Array.from(qa('select[aria-label="选择绑定变量"] option')).map((item) => item.value);
  log('打开表单并定位到目标帧', { candidateStep: at, candidates: record.candidates });
  if (at < 0) {
    record.status = 'missing';
    return record;
  }
  if (config.flow === 'bindingClear') {
    const read = () => ({
      value: q('select[aria-label="选择绑定变量"]')?.value ?? null,
      summary: q('.binding-form > summary')?.textContent?.trim() ?? '',
    });
    record.before = read();
    log('清除前', record.before);
    const clear = qa('button').find((item) => item.textContent.trim() === '清除配置');
    if (!clear) {
      log('找不到清除配置按钮');
      record.status = 'missing';
      return record;
    }
    clear.click();
    await wait(800);
    record.after = read();
    log('清除后', record.after);
    const card = q('.binding-form');
    if (card) {
      card.scrollIntoView({ block: 'center' });
      await wait(400);
    }
    record.status =
      (record.before.value ?? '').startsWith('root#') &&
      record.before.summary.includes('已保存') &&
      record.after.summary.includes('未保存') &&
      record.after.value === ''
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'bindingSwitch') {
    const read = () => ({
      value: q('select[aria-label="选择绑定变量"]')?.value ?? null,
      summary: q('.binding-form > summary')?.textContent?.trim() ?? '',
    });
    record.before = read();
    log('工程 A 的表单', record.before);
    const switched = setSelect('select[aria-label="载入示例模板"]', 'cpp-sort');
    await wait(1200);
    const rerun = clickButton(/^运行$/);
    await waitFor(() => Boolean(q('.binding-form')), 25000);
    // 新工程 trace 可能停在末步（变量已出作用域），先找能选到 a# 的那一帧
    let switchedStep = -1;
    const range = q('.playerbar__timeline input[type="range"]');
    if (range) {
      for (let candidate = 0; candidate <= Number(range.max); candidate += 1) {
        await seek(candidate);
        await wait(150);
        const options = qa('select[aria-label="选择绑定变量"] option').map((item) => item.value);
        if (options.some((value) => value.startsWith('A#'))) {
          switchedStep = candidate;
          break;
        }
      }
    }
    record.switchedStep = switchedStep;
    await wait(300);
    const form = q('.binding-form');
    if (form) form.open = true;
    await wait(300);
    record.after = read();
    log('切到模板工程后', { switched, rerun, after: record.after });
    const card = q('.binding-form');
    if (card) {
      card.scrollIntoView({ block: 'center' });
      await wait(400);
    }
    record.status =
      switched &&
      (record.before.value ?? '').startsWith('root#') &&
      record.after.summary.includes('已保存 图「A」') &&
      (record.after.value ?? '').startsWith('A#')
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'oldConfigAmbiguous') {
    // 旧配置只存 variable=root、没有 bindingId，且当前步有两个同名候选：
    // 表单必须留空让用户选，不能静默预选第一个。
    const select = q('select[aria-label="选择绑定变量"]');
    const applyButton = qa('button').find((item) => item.textContent.trim() === '应用并保存');
    record.form = {
      value: select?.value ?? null,
      options: qa('select[aria-label="选择绑定变量"] option').map((item) => item.value),
      applyDisabled: applyButton ? applyButton.disabled : null,
      summary: q('.binding-form > summary')?.textContent?.trim() ?? '',
    };
    const card = q('.binding-form');
    if (card) {
      card.scrollIntoView({ block: 'center' });
      await wait(400);
    }
    log('旧配置无身份 + 同名多候选时的表单', record.form);
    record.status =
      record.form.value === '' &&
      record.form.options.filter((value) => value.startsWith('root#')).length >= 2 &&
      record.form.applyDisabled === true
        ? 'ok'
        : 'missing';
    return record;
  }

  // 同名身份用例在 seek 之后单独处理，不走边表表单填写
  if (config.flow === 'identity') {
    const rootKeys = record.candidates.filter((value) => value.startsWith('root#'));
    record.rootKeys = rootKeys;
    if (rootKeys.length < 2) {
      log('当前步没有两个同名 root 候选', { rootKeys });
      record.status = 'missing';
      return record;
    }
    setSelect('select[aria-label="绑定类型"]', 'tree');
    setSelect('select[aria-label="选择绑定变量"]', rootKeys[1]);
    await wait(400);
    record.selected = q('select[aria-label="选择绑定变量"]')?.value ?? '';
    log('选中第二个 root 候选', { selected: record.selected, rootKeys });
    if (!clickButton(/应用并保存/)) {
      log('找不到应用并保存按钮');
      record.status = 'missing';
      return record;
    }
    await wait(1500);
    record.saved = savedConfig();
    const card = q('.binding-evidence');
    if (card) {
      card.scrollIntoView({ block: 'center' });
      await wait(400);
    }
    record.binding = bindings();
    record.hasScene = Boolean(q('.binding-evidence__scene'));
    log('保存后的绑定', { saved: record.saved, binding: record.binding.slice(0, 160) });
    const selectedId = record.selected.split('#')[1] ?? '';
    record.status =
      selectedId !== '' &&
      record.saved?.variableBindingId === selectedId &&
      selectedId !== (rootKeys[0].split('#')[1] ?? '') &&
      /1 节点 · 根 9/.test(record.binding) &&
      record.hasScene
        ? 'ok'
        : 'missing';
    return record;
  }
  const wantVariable = config.flow === 'adjList' ? 'adj' : 'edges';
  setSelect('select[aria-label="绑定类型"]', 'graph');
  const edgeKey = record.candidates.find((value) => value.startsWith(wantVariable)) ?? wantVariable;
  setSelect('select[aria-label="选择绑定变量"]', edgeKey);
  setSelect('select[aria-label="图表示法"]', config.flow === 'bindingFail' ? 'matrix' : config.flow === 'adjList' ? 'adjList' : 'edgeList');
  await wait(300);
  record.formBeforeSave = {
    variable: q('select[aria-label="选择绑定变量"]')?.value,
    representation: q('select[aria-label="图表示法"]')?.value,
    u: q('input[aria-label="u 字段"]')?.value ?? null,
    v: q('input[aria-label="v 字段"]')?.value ?? null,
    w: q('input[aria-label="权重字段"]')?.value ?? null,
  };
  log('表单填写完成', record.formBeforeSave);
  if (!clickButton(/应用并保存/)) {
    log('找不到应用并保存按钮');
    record.status = 'missing';
    return record;
  }
  await wait(1500);
  record.saved = savedConfig();
  const card = q('.binding-evidence') ?? q('.binding-form');
  if (card) {
    card.scrollIntoView({ block: 'center' });
    await wait(400);
  }
  record.binding = bindings();
  record.hasScene = Boolean(q('.binding-evidence__scene'));
  record.hasError = Boolean(q('.binding-evidence--error'));
  log('保存配置后的绑定卡片', {
    saved: record.saved,
    binding: record.binding.slice(0, 160),
    hasScene: record.hasScene,
    hasError: record.hasError,
  });

  if (config.flow === 'adjList') {
    record.status =
      record.saved?.representation === 'adjList' &&
      /5 点 · 5 边/.test(record.binding) &&
      record.hasScene &&
      !record.hasError
        ? 'ok'
        : 'missing';
  } else if (config.flow === 'edgeList') {
    record.status =
      record.saved?.representation === 'edgeList' &&
      record.saved?.wField === 'w' &&
      /4 点 · 4 边/.test(record.binding) &&
      record.hasScene &&
      !record.hasError
        ? 'ok'
        : 'missing';
  } else {
    record.status =
      record.saved?.representation === 'matrix' &&
      record.hasError &&
      !record.hasScene &&
      /不是矩阵/.test(record.binding)
        ? 'ok'
        : 'missing';
  }
  return record;
};

return run();
`;

function storagePayload(testCase) {
  const project = {
    name: testCase.project.name,
    language: 'cpp',
    entryId: 'main.cpp',
    files: [{ id: 'main.cpp', path: 'main.cpp', source: testCase.project.source }],
    stdin: '',
  };
  return {
    storage: {
      'codeverse:project': JSON.stringify({
        state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
        version: 2,
      }),
      'codeverse:guide-seen': '1',
      'codeverse:editor-guide-v1': 'done',
      ...(testCase.storage ?? {}),
    },
    query: testCase.query,
  };
}

let failures = 0;
const results = [];
const only = process.env.S2_03_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, { flow: testCase.flow, projectName: testCase.project.name }));
  console.log(`[s2-03] ${testCase.file}`);
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(
    electronBinary,
    [
      '.',
      '--smoke',
      `--smoke-out=${out}`,
      '--smoke-wait=2600',
      `--user-data-dir=${profileDir}`,
      `--smoke-query=${testCase.query}`,
      `--smoke-project=${payloadPath}`,
      `--smoke-script=${scriptPath}`,
    ],
    { cwd: root, stdio: 'inherit', env, timeout: 180000 },
  );
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s2-03] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-03] 未达到预期: ${testCase.file} (${JSON.stringify(record?.binding?.slice?.(0, 120) ?? record ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-03-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      profile: profileDir,
      candidateStep: item.record.candidateStep ?? null,
      form: item.record.formBeforeSave ?? null,
      saved: item.record.saved ?? null,
      binding: item.record.binding ?? null,
      hasScene: item.record.hasScene ?? null,
      hasError: item.record.hasError ?? null,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-03] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-03] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-03] 全部 ${results.length} 张完成 → docs/`);
