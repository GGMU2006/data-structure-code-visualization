/**
 * S1 三入口（课程 / 题库 / 编辑器）与保存配置的同名重绑证据。
 *
 * 与 scripts/s1-shots.mjs 相同的隔离方式：独立临时 user-data-dir + 注入 localStorage/sessionStorage，
 * 渲染进程执行真实点击/拖动并量测最终 UI，结果写同名 .json。
 *
 * 三入口用同一份程序与输入：
 * - 图：`graph/adj-matrix` + `4 3 / 0 1 1 / 1 2 1 / 0 2 1`（0 起编号，4 号点 3 为孤立点）
 * - 树：`tree/inorder` + `1 -1 2 3 -1 -1 -1`（3 节点，根 1，左空，右 2，2 左 3）
 * 题库入口额外覆盖「本题参考代码」路径（eoj-1816 / lc-94）。
 *
 * 运行：pnpm build && node scripts/s1-entry-shots.mjs
 */

import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electronBinary = require('electron');
const outDir = path.join(root, 'docs');
/** 可选前缀：生成当前构建的 S2-03 三入口回归证据时不覆盖 S1 tag 快照 */
const prefix = process.env.S1_ENTRY_PREFIX ?? '';
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-s1-entry-'));
const profileDir = path.join(os.tmpdir(), `codeverse-s1-entry-${process.pid}`);

const GRAPH_INPUT = '4 3\n0 1 1\n1 2 1\n0 2 1';
const TREE_INPUT = '1 -1 2 3 -1 -1 -1';

/**
 * 同名重绑实验：main 与 walk 各有 `root`，进入 walk 后两帧同时存在。
 * 面板身份绑定能取到 main 的 root；保存配置只存变量名，重跑后按名字解析会歧义。
 */
const shadowRoot = `#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int walk(Node *p){
  Node *root = p;
  int sum = 0;
  for (int i = 0; i < 3; i++) {
    sum = sum + root->val;
  }
  return sum;
}
int main(){
  Node *root = new Node(); root->val = 1; root->left = nullptr; root->right = nullptr;
  Node *child = new Node(); child->val = 2; child->left = nullptr; child->right = nullptr;
  root->left = child;
  cout << walk(root) << endl;
}`;

const CASES = [
  {
    file: 's1-entry-course-graph4.png',
    label: '课程入口 · 4 点图',
    query: 'route=algorithm&id=graph/adj-matrix',
    wait: 7000,
    click: '运行',
    waitAfterClick: 8000,
    storage: { 'codeverse:algo-input:graph/adj-matrix': GRAPH_INPUT },
    need: { nodes: 4, edges: 3 },
  },
  {
    file: 's1-entry-problem-graph4.png',
    label: '题库入口 · 4 点图',
    query: 'route=problems&focus=eoj-1816',
    wait: 5000,
    click: '用本题代码生成动画',
    waitAfterClick: 6000,
    need: { nodes: 4, edges: 3 },
  },
  {
    file: 's1-entry-editor-graph4.png',
    label: '编辑器入口 · 4 点图',
    query: 'route=editor&algo=graph/adj-matrix&autorun=1',
    wait: 7000,
    storage: { 'codeverse:algo-input:graph/adj-matrix': GRAPH_INPUT },
    need: { nodes: 4, edges: 3 },
  },
  {
    file: 's1-entry-course-tree3.png',
    label: '课程入口 · 3 节点树',
    query: 'route=algorithm&id=tree/inorder',
    wait: 7000,
    click: '运行',
    waitAfterClick: 8000,
    storage: { 'codeverse:algo-input:tree/inorder': TREE_INPUT },
    need: { nodes: 3, edges: 2, rootLabel: '1' },
  },
  {
    file: 's1-entry-problem-tree3.png',
    label: '题库入口 · 3 节点树',
    query: 'route=problems&focus=lc-94',
    wait: 5000,
    click: '用本题代码生成动画',
    waitAfterClick: 6000,
    need: { nodes: 3, edges: 2, rootLabel: '1' },
  },
  {
    file: 's1-entry-editor-tree3.png',
    label: '编辑器入口 · 3 节点树',
    query: 'route=editor&algo=tree/inorder&autorun=1',
    wait: 7000,
    storage: { 'codeverse:algo-input:tree/inorder': TREE_INPUT },
    need: { nodes: 3, edges: 2, rootLabel: '1' },
  },
  {
    file: 's1-saved-binding-samename.png',
    label: '编辑器 · 同名树保存配置后重跑',
    query: 'route=editor&autorun=1',
    wait: 7000,
    project: { name: 'S1-保存配置同名树', source: shadowRoot },
    need: { nodes: 2, edges: 1 },
    savedBindingProbe: true,
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, operations: [], binding: null };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });

const bindingHeader = () => q('.binding-evidence > header')?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
const bindingFooter = () => q('.binding-evidence > footer')?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
const bindingError = () => q('.binding-evidence--error p')?.textContent?.trim() ?? '';

const measureBinding = () => {
  const box = q('.binding-evidence__scene');
  const svg = box ? box.querySelector('svg') : null;
  const header = bindingHeader();
  const footer = bindingFooter();
  const error = bindingError();
  if (!box || !svg) return { missing: true, header, footer, error };
  const nodes = qa('.binding-evidence__scene .scene-box').map((group) => {
    const rect = group.getBoundingClientRect();
    const valueEl = group.querySelector('.scene-text--value');
    const subEl = group.querySelector('.scene-text--dim');
    const textRect = valueEl ? valueEl.getBoundingClientRect() : null;
    return {
      x: Math.round(rect.x * 10) / 10,
      y: Math.round(rect.y * 10) / 10,
      w: Math.round(rect.width * 10) / 10,
      h: Math.round(rect.height * 10) / 10,
      text: valueEl ? valueEl.textContent.trim() : '',
      sub: subEl ? subEl.textContent.trim() : '',
      textW: textRect ? Math.round(textRect.width * 10) / 10 : 0,
      clipped: valueEl ? valueEl.textContent.includes('…') : false,
    };
  });
  let overlaps = 0;
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) overlaps += 1;
    }
  }
  const svgRect = svg.getBoundingClientRect();
  return {
    header,
    footer,
    error,
    historical: /历史参考/.test(header) || /历史参考/.test(footer),
    nodeCount: nodes.length,
    edgeCount: qa('.binding-evidence__scene .scene-edge').length,
    edgeLabels: qa('.binding-evidence__scene .scene-edge-label').map((node) => node.textContent.trim()).slice(0, 6),
    overlaps,
    nodeSize: nodes.length ? { w: Math.min(...nodes.map((n) => n.w)), h: Math.min(...nodes.map((n) => n.h)) } : null,
    labelFontPx: (() => {
      const el = q('.binding-evidence__scene .scene-text--value');
      return el ? Number.parseFloat(getComputedStyle(el).fontSize) : 0;
    })(),
    clippedLabels: nodes.filter((n) => n.clipped).length,
    labels: nodes.slice(0, 8).map((n) => n.text),
    labelWithSub: nodes.slice(0, 4).map((n) => n.text + '/' + n.sub),
    canvas: {
      width: Number(svg.dataset.sceneWidth || 0),
      height: Number(svg.dataset.sceneHeight || 0),
      scale: Number(svg.dataset.sceneScale || 1),
    },
    rendered: { width: Math.round(svgRect.width), height: Math.round(svgRect.height) },
    visible: {
      width: box.clientWidth,
      height: box.clientHeight,
      scrollWidth: box.scrollWidth,
      scrollHeight: box.scrollHeight,
      scrollLeft: box.scrollLeft,
      scrollTop: box.scrollTop,
    },
  };
};

const matches = (binding) => {
  if (!binding || binding.missing || binding.error) return false;
  if (binding.nodeCount === 0 || binding.historical) return false;
  if (config.need.nodes !== undefined && binding.nodeCount !== config.need.nodes) return false;
  if (config.need.edges !== undefined && binding.edgeCount !== config.need.edges) return false;
  if (config.need.rootLabel !== undefined && binding.labels[0] !== config.need.rootLabel) return false;
  return true;
};

const seekToBinding = async () => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return measureBinding();
  const max = Number(range.max);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  for (let candidate = max - 1; candidate >= Math.max(0, max - 150); candidate -= 1) {
    setter.call(range, String(candidate));
    range.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(110);
    const binding = measureBinding();
    if (matches(binding)) {
      log('拖动进度条到目标结构步', {
        visibleIndex: candidate,
        totalVisible: max + 1,
        header: binding.header,
        nodes: binding.nodeCount,
        edges: binding.edgeCount,
      });
      return binding;
    }
  }
  log('未找到满足条件的结构步', { max });
  return measureBinding();
};

const waitFor = async (predicate, timeout = 15000, interval = 200) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};

const run = async () => {
  await wait(600);
  const clickButton = (text) => {
    const button = qa('button').find((item) => item.textContent.trim() === text);
    if (!button) return false;
    button.click();
    return true;
  };
  if (config.click) {
    // 注入后是从 home 跳到深链，页面可能还没渲染出按钮；课程页也可能已经自动跑完（按钮变“重新运行”）。
    const clicked =
      (await waitFor(() => qa('button').some((item) => item.textContent.trim() === config.click), 8000)) &&
      clickButton(config.click);
    if (!clicked) {
      const rerunClicked = clickButton('重新运行');
      log('未出现入口按钮，按已自动运行处理', { text: config.click, rerunClicked });
    } else {
      log('点击入口按钮', { text: config.click });
    }
    await waitFor(() => q('.playerbar__timeline input[type="range"]') || q('.binding-evidence'), config.waitAfterClick ?? 8000);
    await wait(700);
    // 引擎宿主首次请求可能尚未就绪（课程页在挂载时立刻运行）；再点一次运行重试。
    if (!q('.playerbar__timeline input[type="range"]')) {
      const rerun = clickButton('运行') || clickButton('重新运行');
      log('引擎未就绪，重新点击运行', { clicked: rerun });
      await waitFor(() => q('.playerbar__timeline input[type="range"]'), 12000);
      await wait(700);
    }
  }
  await waitFor(() => q('.binding-evidence'), config.wait ?? 8000);

  record.binding = await seekToBinding();
  log('记录结构绑定', {
    header: record.binding.header,
    footer: record.binding.footer,
    nodes: record.binding.nodeCount,
    edges: record.binding.edgeCount,
    labels: record.binding.labels,
    labelWithSub: record.binding.labelWithSub,
  });

  if (config.savedBindingProbe) {
    // 帧面板里每个调用帧显示自己的变量；统计「同时含 root 变量的帧数」。
    const framesWithRoot = () =>
      qa('.viz-card .scene-frame').filter((group) => /root/.test(group.textContent)).length;
    const seek = async (index) => {
      const range = q('.playerbar__timeline input[type="range"]');
      if (!range) return;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(range, String(index));
      range.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(180);
    };
    // 找到「两个调用帧都有同名 root」的可观察步：此时面板身份仍能绑定，按名字则歧义。
    let target = -1;
    const range = q('.playerbar__timeline input[type="range"]');
    if (range) {
      const max = Number(range.max);
      for (let candidate = 0; candidate <= max; candidate += 1) {
        await seek(candidate);
        if (framesWithRoot() >= 2) {
          target = candidate;
          break;
        }
      }
    }
    record.beforeSave = measureBinding();
    record.beforeSaveFrames = framesWithRoot();
    record.framesText = qa('.viz-card .scene-frame').map((group) => group.textContent.replace(/\s+/g, ' ').trim().slice(0, 60));
    log('定位到两帧同名变量共存的步', {
      visibleIndex: target,
      framesWithRoot: record.beforeSaveFrames,
      framesText: record.framesText,
      header: record.beforeSave.header,
      nodes: record.beforeSave.nodeCount,
      error: record.beforeSave.error,
    });

    const saveButton = qa('button').find((button) => /保存结构配置/.test(button.textContent));
    if (saveButton) {
      saveButton.click();
      await wait(600);
      log('点击保存结构配置', { text: saveButton.textContent.trim() });
    } else {
      log('找不到保存结构配置按钮');
    }
    const storedKey = Object.keys(localStorage).find((key) => key.startsWith('codeverse:binding:'));
    record.savedConfig = storedKey ? localStorage.getItem(storedKey) : null;
    record.afterSave = measureBinding();
    record.afterSaveError = bindingError();
    log('保存配置后的绑定结果（未重跑）', {
      header: record.afterSave.header,
      nodes: record.afterSave.nodeCount,
      error: record.afterSaveError,
    });

    const clicked = clickButton('运行') || clickButton('重启');
    log('点击运行（保存配置后重跑）', { clicked });
    await waitFor(() => q('.binding-evidence') && (q('.binding-evidence__scene') || q('.binding-evidence--error')), 15000);
    await wait(900);
    if (target >= 0) await seek(target);
    record.afterRerun = measureBinding();
    record.afterRerunHeader = bindingHeader();
    record.afterRerunFooter = bindingFooter();
    record.afterRerunError = bindingError();
    log('保存配置重跑后的同名绑定结果', {
      visibleIndex: target,
      header: record.afterRerunHeader,
      nodes: record.afterRerun.nodeCount,
      error: record.afterRerunError,
    });
  }

  const evidence = q('.binding-evidence');
  if (evidence) {
    evidence.scrollIntoView({ block: 'center' });
    await wait(260);
    const rect = evidence.getBoundingClientRect();
    log('把结构绑定证据滚入视野', {
      scrollY: Math.round(window.scrollY),
      top: Math.round(rect.top),
      bottom: Math.round(rect.bottom),
      inView: rect.top >= -4 && rect.bottom <= window.innerHeight + 4,
    });
  }
  record.finalBinding = measureBinding();
  record.panels = qa('.viz-card').map((card) => ({
    title: card.querySelector('.viz-card__title')?.textContent?.trim() ?? '',
    caption: card.querySelector('.viz-card__caption')?.textContent?.trim() ?? '',
    cells: card.querySelectorAll('.scene-cell').length,
    boxes: card.querySelectorAll('.scene-box').length,
  }));
  record.status = config.savedBindingProbe
    ? (record.beforeSave && record.afterRerun ? 'ok' : 'missing')
    : (matches(record.finalBinding) ? 'ok' : 'missing');
  return record;
};

return run();
`;

function projectPayload(testCase) {
  const storage = { ...(testCase.storage ?? {}), 'codeverse:editor-guide-v1': 'done' };
  const session = {};
  if (testCase.project) {
    const project = {
      name: testCase.project.name,
      language: 'cpp',
      entryId: 'main.cpp',
      files: [{ id: 'main.cpp', path: 'main.cpp', source: testCase.project.source }],
    };
    storage['codeverse:project'] = JSON.stringify({
      state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
      version: 2,
    });
  }
  return { storage, session, query: testCase.query };
}

let failures = 0;
const results = [];
const only = process.env.S1_ENTRY_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
const out = path.join(outDir, `${prefix}${testCase.file}`);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const projectPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(projectPath, JSON.stringify(projectPayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(
    scriptPath,
    RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, {
      need: testCase.need ?? {},
      click: testCase.click ?? null,
      waitAfterClick: testCase.waitAfterClick ?? 0,
      wait: testCase.wait ?? 8000,
      savedBindingProbe: Boolean(testCase.savedBindingProbe),
    }),
  );
  const args = [
    '.',
    '--smoke',
    `--smoke-out=${out}`,
    `--smoke-wait=${Math.max(1200, Math.round((testCase.wait ?? 6000) * 0.35))}`,
    `--user-data-dir=${profileDir}`,
    `--smoke-query=${testCase.query}`,
    `--smoke-project=${projectPath}`,
    `--smoke-script=${scriptPath}`,
  ];
  console.log(`[s1-entry] ${testCase.file}`);
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(electronBinary, args, { cwd: root, stdio: 'inherit', env, timeout: 180000 });
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s1-entry] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(
      `[s1-entry] 未达到预期: ${testCase.file} (header=${JSON.stringify(record?.finalBinding?.header ?? null)} nodes=${record?.finalBinding?.nodeCount} edges=${record?.finalBinding?.edgeCount} error=${JSON.stringify(record?.finalBinding?.error ?? null)})`,
    );
    failures += 1;
  }
results.push({ file: `${prefix}${testCase.file}`, record });
}

const summaryPath = path.join(outDir, `${prefix}s1-entry-shots-summary.json`);
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      status: item.record.status,
      binding: item.record.finalBinding && {
        header: item.record.finalBinding.header,
        footer: item.record.finalBinding.footer,
        nodes: item.record.finalBinding.nodeCount,
        edges: item.record.finalBinding.edgeCount,
        labels: item.record.finalBinding.labels,
        labelWithSub: item.record.finalBinding.labelWithSub,
        edgeLabels: item.record.finalBinding.edgeLabels,
        overlaps: item.record.finalBinding.overlaps,
        nodeSize: item.record.finalBinding.nodeSize,
        labelFontPx: item.record.finalBinding.labelFontPx,
        canvas: item.record.finalBinding.canvas,
        rendered: item.record.finalBinding.rendered,
        visible: item.record.finalBinding.visible,
        historical: item.record.finalBinding.historical,
      },
      savedConfig: item.record.savedConfig ?? null,
      afterRerun: item.record.afterRerun
        ? {
            header: item.record.afterRerunHeader,
            footer: item.record.afterRerunFooter,
            error: item.record.afterRerunError,
            nodes: item.record.afterRerun.nodeCount,
          }
        : null,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s1-entry] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s1-entry] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s1-entry] 全部 ${results.length} 张完成 → docs/`);
