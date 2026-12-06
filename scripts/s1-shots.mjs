/**
 * S1 大结构 / 身份 / 字符串容器的真实 UI 证据脚本。
 *
 * 隔离方式：每次运行使用独立临时 user-data-dir，并通过 --smoke-project 预写
 * localStorage/sessionStorage（工程、结构绑定配置、stdin），不触碰真实用户数据。
 *
 * 证据内容：--smoke-script 在渲染进程执行真实操作（拖动进度条、缩放、滚动、切面板），
 * 量测最终 UI 里的节点矩形/标签/可见窗口，结果写成同名 .json 操作记录。
 *
 * 运行：pnpm build && node scripts/s1-shots.mjs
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
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-s1-shots-'));
const profileDir = path.join(os.tmpdir(), `codeverse-s1-shots-${process.pid}`);

const tree31 = `#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int main(){
  Node* nodes[31];
  for(int i=0;i<31;i++){ nodes[i] = new Node(); nodes[i]->val = i; nodes[i]->left = nullptr; nodes[i]->right = nullptr; }
  for(int i=0;i<31;i++){
    if(2*i+1<31) nodes[i]->left = nodes[2*i+1];
    if(2*i+2<31) nodes[i]->right = nodes[2*i+2];
  }
  Node* root = nodes[0];
  cout << root->val << endl;
}`;

const chain40 = `#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int main(){
  Node* root = new Node(); root->val = 0; root->left = nullptr; root->right = nullptr;
  Node* cur = root;
  for(int i=1;i<40;i++){
    Node* next = new Node(); next->val = i; next->left = nullptr; next->right = nullptr;
    cur->left = next; cur = next;
  }
  cout << root->val << endl;
}`;

/**
 * 50 点有向环。用字面量初始化而不是循环写入：
 * 逐格写矩阵会让每步都导出 2500 个元素，16 MiB 录制预算内很快截断，
 * 截断点之后的边不会出现在轨迹里（执行正确但录制不完整）。
 */
const graph50 = (() => {
  const rows = [];
  for (let i = 0; i < 50; i += 1) {
    const row = Array.from({ length: 50 }, () => 0);
    row[(i + 1) % 50] = 1;
    rows.push(`{${row.join(',')}}`);
  }
  return `#include <iostream>
using namespace std;
int main(){
  int g[50][50] = {
  ${rows.join(',\n  ')}
  };
  cout << g[0][1] << endl;
}`;
})();

const shadowRoot = `#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
Node* makeRoot(int v){
  Node* root = new Node(); root->val = v; root->left = nullptr; root->right = nullptr;
  return root;
}
int main(){
  Node* root = new Node(); root->val = 1; root->left = nullptr; root->right = nullptr;
  Node* child = new Node(); child->val = 2; child->left = nullptr; child->right = nullptr;
  root->left = child;
  Node* other = makeRoot(5);
  cout << root->val << other->val << endl;
}`;

const intMatrix = `#include <iostream>
using namespace std;
int main(){
  int a[2][2] = {{1,2},{3,4}};
  int a_size = 2;
  cout << a[1][1] << endl;
}`;

const stringVector = `#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){
  vector<string> a;
  a.push_back("alpha");
  a.push_back("");
  a.push_back("gamma");
  a.pop_back();
  cout << a.size() << endl;
}`;

const crossScope = `#include <iostream>
#include <vector>
#include <string>
using namespace std;
void show(){
  int a[2][2] = {{1,2},{3,4}};
  int a_size = 2;
  cout << a[1][1] << endl;
}
int main(){
  vector<string> a;
  a.push_back("hello");
  show();
  cout << a[0] << endl;
}`;

/**
 * S1-05-03 长字符串：教学子集的 string 槽容量是 64 字节（最多 63 字节），
 * 因此用 63 字符（分 2 段）+ 45 字符（分 1 段）验证“完整显示、无省略号”。
 */
const longStrings = `#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){
  vector<string> a;
  a.push_back("${'a'.repeat(63)}");
  a.push_back("${'b'.repeat(45)}");
  cout << a.size() << endl;
}`;

const graphBinding = { kind: 'graph', variable: 'g', n: 50, directed: true, start: 0 };

const CASES = [
  { file: 's1-31-node-tree.png', name: 'S1-31节点完全二叉树', source: tree31, wait: 6000, mode: 'binding' },
  { file: 's1-31-node-tree-fit.png', name: 'S1-31节点完全二叉树', source: tree31, wait: 6000, mode: 'binding', view: 'fit' },
  { file: 's1-deep-chain-tree.png', name: 'S1-单链深树40层', source: chain40, wait: 6000, mode: 'binding' },
  { file: 's1-deep-chain-tree-fit.png', name: 'S1-单链深树40层', source: chain40, wait: 6000, mode: 'binding', view: 'fit' },
  { file: 's1-50-node-graph.png', name: 'S1-50点图', source: graph50, stdin: '50\n', wait: 9000, mode: 'binding', binding: graphBinding },
  { file: 's1-50-node-graph-fit.png', name: 'S1-50点图', source: graph50, stdin: '50\n', wait: 9000, mode: 'binding', view: 'fit', binding: graphBinding },
  { file: 's1-r05-identity-binding.png', name: 'S1-R05同名树绑定', source: shadowRoot, wait: 6000, mode: 'binding' },
  { file: 's1-r09-int-matrix.png', name: 'S1-R09整数矩阵', source: intMatrix, wait: 6000, mode: 'panel', need: { cells: 4 } },
  { file: 's1-r09-string-vector.png', name: 'S1-R09字符串容器', source: stringVector, wait: 6000, mode: 'panel', need: { chips: 2 } },
  { file: 's1-r09-cross-scope.png', name: 'S1-R09跨作用域同名', source: crossScope, wait: 6000, mode: 'panel', need: { chips: 1, cells: 4 } },
  {
    file: 's1-strings-long.png',
    name: 'S1-长字符串63字符',
    source: longStrings,
    wait: 6000,
    mode: 'panel',
    need: { chips: 3 },
    needCaption: '最长 63 字符',
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, mode: config.mode, finalView: config.view, operations: [], panels: [], binding: null };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });

const cardSummary = () => qa('.viz-card').map((card) => ({
  title: card.querySelector('.viz-card__title')?.textContent?.trim() ?? '',
  caption: card.querySelector('.viz-card__caption')?.textContent?.trim() ?? '',
  chips: card.querySelectorAll('.scene-chip').length,
  cells: card.querySelectorAll('.scene-cell').length,
  boxes: card.querySelectorAll('.scene-box').length,
  labels: card.querySelectorAll('.scene-label').length,
  chipTexts: Array.from(card.querySelectorAll('.scene-chip .scene-text--value')).slice(0, 8).map((node) => node.textContent.trim()),
  chipClipped: Array.from(card.querySelectorAll('.scene-chip .scene-text--value')).filter((node) => node.textContent.includes('…')).length,
}));

const totals = (panels) => panels.reduce((sum, panel) => ({
  chips: sum.chips + panel.chips,
  cells: sum.cells + panel.cells,
  boxes: sum.boxes + panel.boxes,
}), { chips: 0, cells: 0, boxes: 0 });

const measureBinding = () => {
  const box = q('.binding-evidence__scene');
  const svg = box ? box.querySelector('svg') : null;
  const header = q('.binding-evidence > header')?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
  const footer = q('.binding-evidence > footer')?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
  if (!box || !svg) return { missing: true, header, footer };
  const nodes = qa('.binding-evidence__scene .scene-box').map((group) => {
    const rect = group.getBoundingClientRect();
    const valueEl = group.querySelector('.scene-text--value');
    const textRect = valueEl ? valueEl.getBoundingClientRect() : null;
    return {
      x: Math.round(rect.x * 10) / 10,
      y: Math.round(rect.y * 10) / 10,
      w: Math.round(rect.width * 10) / 10,
      h: Math.round(rect.height * 10) / 10,
      text: valueEl ? valueEl.textContent.trim() : '',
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
  const font = (() => {
    const el = q('.binding-evidence__scene .scene-text--value');
    return el ? Number.parseFloat(getComputedStyle(el).fontSize) : 0;
  })();
  const svgRect = svg.getBoundingClientRect();
  const visible = {
    width: box.clientWidth,
    height: box.clientHeight,
    scrollWidth: box.scrollWidth,
    scrollHeight: box.scrollHeight,
    scrollLeft: box.scrollLeft,
    scrollTop: box.scrollTop,
  };
  return {
    header,
    footer,
    historical: /历史参考/.test(header) || /历史参考/.test(footer),
    nodeCount: nodes.length,
    edgeCount: qa('.binding-evidence__scene .scene-edge').length,
    overlaps,
    nodeSize: nodes.length ? { w: Math.min(...nodes.map((n) => n.w)), h: Math.min(...nodes.map((n) => n.h)) } : null,
    labelFontPx: font,
    clippedLabels: nodes.filter((n) => n.clipped).length,
    widestTextRatio: nodes.length ? Math.max(...nodes.map((n) => n.textW / Math.max(1, n.w))) : 0,
    labels: nodes.slice(0, 8).map((n) => n.text),
    canvas: {
      width: Number(svg.dataset.sceneWidth || 0),
      height: Number(svg.dataset.sceneHeight || 0),
      scale: Number(svg.dataset.sceneScale || 1),
    },
    rendered: { width: Math.round(svgRect.width), height: Math.round(svgRect.height) },
    visible,
    observationX: svgRect.width > 0 ? Math.round((box.clientWidth / svgRect.width) * 100) / 100 : 1,
  };
};

const satisfied = (panels) => {
  const sum = totals(panels);
  for (const [key, wanted] of Object.entries(config.need || {})) {
    if ((sum[key] || 0) < wanted) return false;
  }
  if (config.needCaption && !panels.some((panel) => panel.caption.includes(config.needCaption))) return false;
  return true;
};

const seekToContent = async () => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return null;
  const max = Number(range.max);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  for (let candidate = max - 1; candidate >= Math.max(0, max - 90); candidate -= 1) {
    setter.call(range, String(candidate));
    range.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(110);
    if (config.mode === 'binding') {
      const binding = measureBinding();
      if (binding && !binding.missing && binding.nodeCount > 0 && !binding.historical) {
        log('拖动进度条到可观察步', { visibleIndex: candidate, max, header: binding.header });
        return binding;
      }
    } else if (satisfied(cardSummary())) {
      log('拖动进度条到面板有内容的步', { visibleIndex: candidate, max, panels: totals(cardSummary()) });
      return measureBinding();
    }
  }
  log('未找到满足条件的历史步，停留在当前可用步', { max });
  return measureBinding();
};

const zoomButtons = () => qa('.binding-evidence > header .mini-btn');
const clickZoom = (index) => {
  const button = zoomButtons()[index];
  if (!button) return null;
  button.click();
  return button.textContent.trim();
};

const run = async () => {
  await wait(1200);
  record.binding = await seekToContent();
  record.panels = cardSummary();
  log('记录初始绑定与面板', { panels: record.panels.length, totals: totals(record.panels) });

  const box = q('.binding-evidence__scene');
  if (box && box.scrollWidth > box.clientWidth) {
    box.scrollLeft = Math.round(box.clientWidth * 0.6);
    await wait(180);
    const scrolled = measureBinding();
    log('横向滚动结构画布', { scrollLeft: scrolled.visible.scrollLeft, scrollWidth: scrolled.visible.scrollWidth });
    box.scrollLeft = 0;
    await wait(120);
  }
  if (box && box.scrollHeight > box.clientHeight) {
    box.scrollTop = Math.round(box.clientHeight * 0.6);
    await wait(180);
    const scrolled = measureBinding();
    log('纵向滚动结构画布', { scrollTop: scrolled.visible.scrollTop, scrollHeight: scrolled.visible.scrollHeight });
    box.scrollTop = 0;
    await wait(120);
  }

  const minus = clickZoom(0);
  if (minus) {
    await wait(240);
    const binding = measureBinding();
    log('点击缩小', { button: minus, zoom: binding.canvas.scale, rendered: binding.rendered, observationX: binding.observationX });
  }
  const plus = clickZoom(2);
  if (plus) {
    await wait(240);
    const binding = measureBinding();
    log('点击放大', { button: plus, zoom: binding.canvas.scale, rendered: binding.rendered, observationX: binding.observationX });
  }
  const resetZoom = clickZoom(1);
  if (resetZoom) {
    await wait(240);
    const binding = measureBinding();
    log('恢复 1:1', { button: resetZoom, zoom: binding.canvas.scale, rendered: binding.rendered });
  }
  const fit = clickZoom(3);
  if (fit) {
    await wait(240);
    const binding = measureBinding();
    log('点击全览（整幅可见）', { button: fit, zoom: binding.canvas.scale, rendered: binding.rendered, observationX: binding.observationX });
  }

  // 最终观察状态：可读性取证停在 1:1 并把根节点区域滚到视野中央；全貌取证停在全览
  if (config.view === 'fit') {
    const fitAgain = clickZoom(3);
    if (fitAgain) await wait(240);
  } else {
    const back = clickZoom(1);
    if (back) await wait(240);
  }
  const finalBox = q('.binding-evidence__scene');
  const finalSvg = finalBox ? finalBox.querySelector('svg') : null;
  if (finalBox && finalSvg) {
    const width = finalSvg.getBoundingClientRect().width;
    finalBox.scrollLeft = Math.max(0, Math.round((width - finalBox.clientWidth) / 2));
    finalBox.scrollTop = 0;
    await wait(160);
  }
  const evidence = q('.binding-evidence');
  if (evidence) {
    evidence.scrollIntoView({ block: 'center' });
    await wait(200);
    const rect = evidence.getBoundingClientRect();
    log('把结构绑定证据滚入视野', {
      scrollY: Math.round(window.scrollY),
      top: Math.round(rect.top),
      bottom: Math.round(rect.bottom),
      inView: rect.top >= -4 && rect.bottom <= window.innerHeight + 4,
    });
  }

  const select = q('.viz-panel-select');
  if (select) {
    const options = Array.from(select.options).map((option) => ({ value: option.value, label: option.textContent.trim() }));
    record.panelOptions = options;
    if (config.mode === 'binding' && options.length > 2) {
      select.value = 'frames';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(320);
      log('切换面板到调用栈（单面板观察）', { value: select.value, visibleCards: qa('.viz-card').length });
    }
  }

  record.finalBinding = measureBinding();
  record.finalPanels = cardSummary();
  record.finalTotals = totals(record.finalPanels);
  if (config.mode === 'binding') {
    record.status = record.finalBinding && record.finalBinding.nodeCount > 0 && !record.finalBinding.historical ? 'ok' : 'missing';
  } else {
    record.status = satisfied(record.finalPanels) ? 'ok' : 'missing';
  }
  return record;
};

return run();
`;

function projectPayload(testCase) {
  const project = {
    name: testCase.name,
    language: 'cpp',
    entryId: 'main.cpp',
    files: [{ id: 'main.cpp', path: 'main.cpp', source: testCase.source }],
  };
  const storage = {
    'codeverse:project': JSON.stringify({
      state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
      version: 2,
    }),
    'codeverse:editor-guide-v1': 'done',
  };
  if (testCase.binding) {
    storage[`codeverse:binding:${testCase.name}:main.cpp`] = JSON.stringify(testCase.binding);
  }
  const session = testCase.stdin ? { 'codeverse:editor:stdin': testCase.stdin } : {};
  return { storage, session, query: "route=editor&autorun=1" };
}

let failures = 0;
const results = [];
const only = process.env.S1_SHOTS_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const projectPath = path.join(workDir, `${testCase.file}.project.json`);
  fs.writeFileSync(projectPath, JSON.stringify(projectPayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(
    scriptPath,
    RENDERER_SCRIPT(`${testCase.name} · ${testCase.file}`, {
      mode: testCase.mode,
      view: testCase.view ?? 'read',
      need: testCase.need ?? null,
      needCaption: testCase.needCaption ?? null,
    }),
  );
  const args = [
    '.',
    '--smoke',
    `--smoke-out=${out}`,
    `--smoke-wait=${testCase.wait ?? 6000}`,
    `--user-data-dir=${profileDir}`,
    '--smoke-query=route=editor&autorun=1',
    `--smoke-project=${projectPath}`,
    `--smoke-script=${scriptPath}`,
  ];
  console.log(`[s1-shots] ${testCase.file}`);
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(electronBinary, args, { cwd: root, stdio: 'inherit', env, timeout: 180000 });
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s1-shots] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(
      `[s1-shots] 未达到预期: ${testCase.file} (binding=${JSON.stringify(record?.finalBinding?.header ?? null)} totals=${JSON.stringify(record?.finalTotals ?? null)})`,
    );
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's1-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      mode: item.record.mode,
      status: item.record.status,
      binding: item.record.finalBinding && {
        header: item.record.finalBinding.header,
        footer: item.record.finalBinding.footer,
        historical: item.record.finalBinding.historical,
        nodeCount: item.record.finalBinding.nodeCount,
        edgeCount: item.record.finalBinding.edgeCount,
        overlaps: item.record.finalBinding.overlaps,
        nodeSize: item.record.finalBinding.nodeSize,
        labelFontPx: item.record.finalBinding.labelFontPx,
        clippedLabels: item.record.finalBinding.clippedLabels,
        widestTextRatio: item.record.finalBinding.widestTextRatio,
        labels: item.record.finalBinding.labels,
        canvas: item.record.finalBinding.canvas,
        rendered: item.record.finalBinding.rendered,
        visible: item.record.finalBinding.visible,
        observationX: item.record.finalBinding.observationX,
      },
      panels: item.record.finalPanels,
      totals: item.record.finalTotals,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s1-shots] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s1-shots] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s1-shots] 全部 ${results.length} 张完成 → docs/`);
