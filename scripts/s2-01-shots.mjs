/**
 * S2-01 与 S1 遗留补拍的同一批 UI 证据。
 *
 * 覆盖：
 * - S2-01 配置带 bindingId：同名跨帧保存→重跑仍指向同一容器；配置 JSON 含身份字段。
 * - S2-01 降级：身份失效 + 名字唯一 → 按名回退并在 UI 标注；身份失效 + 同名歧义 → 明确报错/提示重选。
 * - S1 D.3 文案：找不到树根时点明“可能尚未声明或已退出作用域”。
 * - S1 D.2 补拍：带权无向图的当前构建 UI（10/15/30、无箭头）。
 *
 * 隔离：独立临时 user-data-dir + 注入式工程/配置；渲染进程执行真实点击与拖动，结果写同名 .json。
 * 运行：pnpm build && node scripts/s2-01-shots.mjs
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
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-s2-01-'));
const profileDir = path.join(os.tmpdir(), `codeverse-s2-01-${process.pid}`);

/** main 与 walk 各有一个 root：保存配置后必须靠身份才不歧义。 */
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

/** 只有 main 一个 root：名字唯一，用于验证“身份失效 → 按名回退”。 */
const uniqueRoot = `#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int main(){
  Node *root = new Node(); root->val = 1; root->left = nullptr; root->right = nullptr;
  Node *child = new Node(); child->val = 2; child->left = nullptr; child->right = nullptr;
  root->left = child;
  cout << root->val << endl;
}`;

/** 只含 cin/cout 的最小程序：用输出证明“用的是哪份输入”。 */
const sumProgram = `#include <iostream>
using namespace std;
int main(){
  int n, m;
  cin >> n >> m;
  cout << n + m << endl;
}`;

/** G 规模由输入 n 决定：用于验证“保存的旧 n 不覆盖本次运行输入”。 */
const graphNProgram = `#include <iostream>
using namespace std;
// @panel G kind=graphMatrix label=邻接矩阵 directed=0 weighted=0
int G[20][20];
int main(){
  int n, m;
  cin >> n >> m;
  for(int i=0;i<n;i++) for(int j=0;j<n;j++) G[i][j] = 0;
  for(int k=0;k<m;k++){ int u, v; cin >> u >> v; G[u][v] = 1; G[v][u] = 1; }
  cout << n << endl;
}`;

/** 读取 n 个整数放进 vector 再求和：覆盖 S2-01 提示词里的“支持的 vector 程序”路径。 */
const vectorProgram = `#include <iostream>
#include <vector>
using namespace std;
int main(){
  int n;
  cin >> n;
  vector<int> a;
  for (int i = 0; i < n; i++) { int x; cin >> x; a.push_back(x); }
  int sum = 0;
  for (int i = 0; i < a.size(); i++) sum += a[i];
  cout << sum << endl;
}`;

const CASES = [
  {
    file: 's2-01-import-once.png',
    label: 'S2-01 深链导入在一次导航会话内只消费一次',
    query: 'route=editor&algo=dp/lcs&autorun=1',
    flow: 'importOnce',
    projectName: 'S2-01 导入一次工程',
    project: { name: 'S2-01 导入一次工程', source: sumProgram, stdin: '5 6\n' },
  },
  {
    file: 's2-01-import-refresh.png',
    label: 'S2-01 刷新语义：同一 URL 新页面加载会重新消费深链（已声明允许）',
    query: 'route=editor&algo=dp/lcs&autorun=1',
    flow: 'importRefresh',
    projectName: 'S2-01 导入一次工程',
  },
  {
    file: 's2-01-vector-input.png',
    label: 'S2-01 vector 程序：输入→运行→改输入→重跑',
    query: 'route=editor&autorun=1',
    flow: 'vectorInput',
    project: { name: 'S2-01 vector 输入', source: vectorProgram, stdin: '3\n1 2 3\n' },
  },
  {
    file: 's2-01-editor-remount.png',
    label: 'S2-01 切离编辑器再返回：工程与输入恢复',
    query: 'route=editor',
    flow: 'remount',
    project: { name: 'S2-01 重挂载工程', source: sumProgram, stdin: '6 7\n' },
  },
  {
    file: 's2-01-editor-import-backup.png',
    label: 'S2-01 深链导入算法后可恢复导入前工程',
    query: 'route=editor&algo=dp/lcs&autorun=1',
    flow: 'importBackup',
    projectName: 'S2-01 导入前工程',
    project: { name: 'S2-01 导入前工程', source: sumProgram, stdin: '8 9\n' },
  },
  {
    file: 's2-01-graph-n-runtime.png',
    label: 'S2-01 图 n 以本次运行输入为准（保存的旧 n 不覆盖）',
    query: 'route=editor&autorun=1',
    flow: 'graphN',
    project: { name: 'S2-01 图 n 归属', source: graphNProgram, stdin: '4 3\n0 1\n1 2\n0 2\n' },
  },
  {
    file: 's2-01-stdin-stale.png',
    label: 'S2-01 运行后改输入：提示过期且沿用本次运行输入',
    query: 'route=editor&autorun=1',
    flow: 'stdinStale',
    project: { name: 'S2-01 输入持久化', source: sumProgram, stdin: '4 3\n' },
  },
  {
    file: 's2-01-stdin-restart.png',
    label: 'S2-01 重启后源码与 stdin 恢复（同一 profile 的新进程）',
    query: 'route=editor&autorun=1',
    flow: 'stdinRestart',
  },
  {
    file: 's2-01-config-bindingid.png',
    label: 'S2-01 配置带绑定身份：同名跨帧保存→重跑',
    query: 'route=editor&autorun=1',
    flow: 'saveRerun',
    project: { name: 'S2-01 同名树保存重跑', source: shadowRoot },
  },
  {
    file: 's2-01-config-fallback.png',
    label: 'S2-01 身份失效但名字唯一：按名回退并标注',
    query: 'route=editor&autorun=1',
    flow: 'fallback',
    project: { name: 'S2-01 身份失效回退', source: uniqueRoot },
    binding: { kind: 'tree', variable: 'root', variableBindingId: 'b-stale', leftField: 'left', rightField: 'right' },
  },
  {
    file: 's2-01-config-ambiguous.png',
    label: 'S2-01 身份失效且同名歧义：明确诊断并提示重选',
    query: 'route=editor&autorun=1',
    flow: 'ambiguous',
    project: { name: 'S2-01 同名歧义诊断', source: shadowRoot },
    binding: { kind: 'tree', variable: 'root', variableBindingId: 'b-stale', leftField: 'left', rightField: 'right' },
  },
  {
    file: 's1-post-d3-root-not-found.png',
    label: 'S1 D.3 找不到树根的文案（未声明/已退出作用域）',
    query: 'route=editor&algo=tree/inorder&autorun=1',
    flow: 'copy',
  },
  {
    file: 's1-post-02-02-weighted-undirected.png',
    label: 'S1-02-02 带权无向图当前构建 UI',
    query: 'route=algorithm&id=graph/adj-matrix',
    flow: 'weighted',
    storage: { 'codeverse:algo-input:graph/adj-matrix': '3 3\n0 1 10\n1 2 15\n0 2 30' },
    need: { nodes: 3, edges: 3, labels: ['10', '15', '30'] },
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });

const header = () => q('.binding-evidence > header')?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
const footer = () => q('.binding-evidence > footer')?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
const errorText = () => q('.binding-evidence--error p')?.textContent?.trim() ?? '';
const warnings = () => qa('.binding-evidence__warning').map((node) => node.textContent.trim());

const measure = () => {
  const box = q('.binding-evidence__scene');
  const svg = box ? box.querySelector('svg') : null;
  const result = { header: header(), footer: footer(), error: errorText(), warnings: warnings() };
  if (!box || !svg) return { ...result, nodes: 0, edges: 0, edgeLabels: [], missing: true };
  const rects = qa('.binding-evidence__scene .scene-box').map((group) => {
    const rect = group.getBoundingClientRect();
    const value = group.querySelector('.scene-text--value');
    return { x: rect.x, y: rect.y, w: rect.width, h: rect.height, text: value ? value.textContent.trim() : '' };
  });
  let overlaps = 0;
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const a = rects[i];
      const b = rects[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) overlaps += 1;
    }
  }
  const svgRect = svg.getBoundingClientRect();
  return {
    ...result,
    nodes: rects.length,
    edges: qa('.binding-evidence__scene .scene-edge').length,
    edgeLabels: qa('.binding-evidence__scene .scene-edge-label').map((node) => node.textContent.trim()),
    labels: rects.map((item) => item.text),
    overlaps,
    canvas: { width: Number(svg.dataset.sceneWidth || 0), height: Number(svg.dataset.sceneHeight || 0), scale: Number(svg.dataset.sceneScale || 1) },
    rendered: { width: Math.round(svgRect.width), height: Math.round(svgRect.height) },
  };
};

const seek = async (visibleIndex) => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(range, String(visibleIndex));
  range.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(200);
  return true;
};

const seekToTwoFrames = async () => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return -1;
  const max = Number(range.max);
  for (let candidate = 0; candidate <= max; candidate += 1) {
    await seek(candidate);
    const framesWithRoot = qa('.viz-card .scene-frame').filter((group) => /root/.test(group.textContent)).length;
    if (framesWithRoot >= 2) return candidate;
  }
  return -1;
};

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

const scrollEvidenceIntoView = async () => {
  const evidence = q('.binding-evidence');
  if (!evidence) return;
  evidence.scrollIntoView({ block: 'center' });
  await wait(260);
  const rect = evidence.getBoundingClientRect();
  log('把结构绑定证据滚入视野', {
    scrollY: Math.round(window.scrollY),
    top: Math.round(rect.top),
    bottom: Math.round(rect.bottom),
    inView: rect.top >= -4 && rect.bottom <= window.innerHeight + 4,
  });
};

const seekToNodes = async (wanted) => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return -1;
  const max = Number(range.max);
  for (let candidate = max - 1; candidate >= 0; candidate -= 1) {
    await seek(candidate);
    if (measure().nodes === wanted) return candidate;
  }
  return -1;
};

const consoleText = () => q('.editor-console pre')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const chipTexts = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
const clickExact = (text) => {
  const button = qa('button').find((item) => item.textContent.trim() === text);
  if (!button) return false;
  button.click();
  return true;
};
const openStdinPanel = async () => {
  clickExact('输入数据');
  await wait(260);
  return Boolean(q('.editor-stdin textarea'));
};
const stdinValue = () => q('.editor-stdin textarea')?.value ?? null;
const setStdinValue = (value) => {
  const area = q('.editor-stdin textarea');
  if (!area) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  setter.call(area, value);
  area.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
};
const persistedStdin = () => {
  try {
    return JSON.parse(localStorage.getItem('codeverse:project') ?? '{}')?.state?.project?.stdin ?? null;
  } catch {
    return null;
  }
};

const run = async () => {
  await wait(800);

  if (config.flow === 'importOnce') {
    // 口径：一次导航会话内只消费一次。导入后编辑器会把路由 replace 成不带 algo 的 editor，
    // 因此之后切走再回来（重挂载）不会重放导入；浏览器 URL 是否残留 algo 与此无关（router
    // 从不写 URL），不作为证据。刷新语义另见 importRefresh。
    const title = () => q('.editor-toolbar__title strong')?.textContent?.trim() ?? '';
    const restoreButton = () => qa('button').find((button) => button.textContent.trim() === '恢复导入前工程');
    const navTo = async (label) => {
      const item = qa('.navrail button').find((button) => button.textContent.trim() === label);
      if (!item) return false;
      item.click();
      await wait(700);
      return true;
    };
    await waitFor(() => title() && title() !== config.projectName, 15000);
    await wait(500);
    record.imported = { title: title(), hasRestore: Boolean(restoreButton()) };
    log('首次深链导入（路由参数被消费一次）', record.imported);
    const restore = restoreButton();
    if (!restore) {
      log('找不到恢复按钮');
      record.status = 'missing';
      return record;
    }
    restore.click();
    await waitFor(() => title() === config.projectName, 10000);
    await wait(900);
    record.afterRestore = {
      title: title(),
      stdin: (await openStdinPanel()) ? stdinValue() : null,
      hasRestore: Boolean(restoreButton()),
    };
    log('恢复导入前工程后', record.afterRestore);

    // 切走再回来：路由已 replace 成不带 algo 的 editor，重挂载不重放导入
    const away = await navTo('算法库');
    const back = await navTo('编辑器');
    await waitFor(() => Boolean(q('.editor-toolbar')), 12000);
    await wait(1200);
    record.afterRoundTrip = {
      title: title(),
      hasRestore: Boolean(restoreButton()),
      stdin: (await openStdinPanel()) ? stdinValue() : null,
    };
    log('切走再回编辑器（重挂载）不重放导入', { ...record.afterRoundTrip, away, back });
    record.status =
      record.imported.title !== config.projectName &&
      record.imported.hasRestore &&
      record.afterRestore.title === config.projectName &&
      record.afterRoundTrip.title === config.projectName &&
      record.afterRoundTrip.hasRestore === false
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'importRefresh') {
    // 刷新 = 新页面加载：路由重新从 URL 读 algo，允许重新消费深链（S2-02 前的产品决定）。
    const title = () => q('.editor-toolbar__title strong')?.textContent?.trim() ?? '';
    await waitFor(() => title() && title() !== config.projectName, 15000);
    await wait(600);
    record.view = {
      title: title(),
      hasRestore: qa('button').some((button) => button.textContent.trim() === '恢复导入前工程'),
      url: window.location.search,
    };
    log('同一 URL 新页面加载后再次导入', record.view);
    record.status = record.view.title !== config.projectName && record.view.hasRestore ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'vectorInput') {
    const runAndRead = async () => {
      const range = q('.playerbar__timeline input[type="range"]');
      if (range) await seek(Number(range.max));
      await wait(400);
      return consoleText();
    };
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    record.before = { output: await runAndRead(), stdin: (await openStdinPanel()) ? stdinValue() : null };
    log('首次运行（vector 程序）', record.before);
    setStdinValue('4\\n10 20 30 40\\n');
    await wait(400);
    if (!clickButton(/^运行$/)) {
      log('找不到运行按钮');
      record.status = 'missing';
      return record;
    }
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    await wait(900);
    record.after = { output: await runAndRead(), stdin: stdinValue(), chips: chipTexts() };
    log('改输入重跑', record.after);
    record.status =
      record.before.output === '6' && record.after.output === '100' && !record.after.chips.some((item) => /已修改/.test(item))
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'remount' || config.flow === 'importBackup') {
    const title = () => q('.editor-toolbar__title strong')?.textContent?.trim() ?? '';
    const navTo = async (label) => {
      const item = qa('.navrail button').find((button) => button.textContent.trim() === label);
      if (!item) return false;
      item.click();
      await wait(700);
      return true;
    };
    if (config.flow === 'remount') {
      await waitFor(() => Boolean(q('.editor-toolbar')), 12000);
      if (!(await openStdinPanel())) await wait(300);
      record.before = { title: title(), stdin: stdinValue(), chips: chipTexts() };
      log('切离前', record.before);
      const toCatalog = await navTo('算法库');
      await wait(500);
      record.catalogVisible = Boolean(q('.page--catalog-page, .catalog-page, [class*="catalog"]'));
      const backToEditor = await navTo('编辑器');
      await waitFor(() => Boolean(q('.editor-toolbar')), 12000);
      await wait(400);
      if (!(await openStdinPanel())) await wait(300);
      record.after = { title: title(), stdin: stdinValue(), chips: chipTexts() };
      log('返回编辑器后', { ...record.after, toCatalog, backToEditor, catalogVisible: record.catalogVisible });
      record.status =
        record.before.title === record.after.title &&
        record.before.stdin === record.after.stdin &&
        toCatalog &&
        backToEditor
          ? 'ok'
          : 'missing';
      return record;
    }
    // importBackup：深链导入算法后，用“恢复导入前工程”回到原工程（含 stdin）
    await waitFor(() => title() && title() !== config.projectName, 15000);
    await wait(600);
    record.imported = { title: title(), chips: chipTexts() };
    const restore = qa('button').find((button) => button.textContent.trim() === '恢复导入前工程');
    record.hasRestoreButton = Boolean(restore);
    log('深链导入算法后', { ...record.imported, hasRestoreButton: record.hasRestoreButton });
    if (restore) {
      restore.click();
      await wait(900);
      record.afterClickTitle = title();
      record.afterClickRestore = qa('button').some((button) => button.textContent.trim() === '恢复导入前工程');
      record.persistedProject = (() => {
        try {
          const state = JSON.parse(localStorage.getItem('codeverse:project') ?? '{}')?.state;
          return {
            project: state?.project?.name ?? null,
            workspaces: Object.fromEntries(
              Object.entries(state?.workspaces ?? {}).map(([key, value]) => [key, value?.project?.name ?? null]),
            ),
          };
        } catch {
          return null;
        }
      })();
      log('点击后立即观察', {
        title: record.afterClickTitle,
        restoreStillVisible: record.afterClickRestore,
        persisted: record.persistedProject,
      });
      await waitFor(() => title() === config.projectName, 8000);
      await wait(300);
      if (!(await openStdinPanel())) await wait(300);
    }
    record.after = { title: title(), stdin: stdinValue(), chips: chipTexts() };
    log('点击恢复导入前工程后', record.after);
    record.status =
      record.imported.title !== config.projectName && record.hasRestoreButton && record.after.title === config.projectName
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'graphN') {
    // 停在“当前步”的绑定上（不是历史参考），避免截图里出现历史徽章。
    const seekCurrentGraph = async (wanted) => {
      const range = q('.playerbar__timeline input[type="range"]');
      if (!range) return -1;
      const max = Number(range.max);
      for (let candidate = max - 1; candidate >= 0; candidate -= 1) {
        await seek(candidate);
        const current = measure();
        if (current.nodes === wanted && !/历史参考/.test(current.header)) return candidate;
      }
      return -1;
    };
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    record.beforeSaveIndex = await seekCurrentGraph(4);
    record.beforeSave = measure();
    log('首次运行后的图绑定', {
      visibleIndex: record.beforeSaveIndex,
      nodes: record.beforeSave.nodes,
      edges: record.beforeSave.edges,
      header: record.beforeSave.header,
    });

    if (!clickButton(/保存结构配置/)) {
      log('找不到保存结构配置按钮');
      record.status = 'missing';
      return record;
    }
    await wait(600);
    const storedKey = Object.keys(localStorage).find((key) => key.startsWith('codeverse:binding:'));
    record.savedConfig = storedKey ? localStorage.getItem(storedKey) : null;
    log('保存图配置（含旧 n）', { config: record.savedConfig ? JSON.parse(record.savedConfig) : null });

    const opened = await openStdinPanel();
    const typed = setStdinValue('10 3\\n0 1\\n1 2\\n0 2\\n');
    await wait(400);
    log('把输入从 4 改为 10', { opened, typed, chips: chipTexts() });

    if (!clickButton(/^运行$/)) {
      log('找不到运行按钮');
      record.status = 'missing';
      return record;
    }
    log('点击运行（新输入）');
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    await wait(900);
    record.afterRerunIndex = await seekCurrentGraph(10);
    record.afterRerun = measure();
    record.afterRerunStepId = (record.afterRerun.footer.match(/step [^ ]*:(\\d+)/) || [])[1] ?? null;
    log('改输入重跑后的图绑定', {
      visibleIndex: record.afterRerunIndex,
      nodes: record.afterRerun.nodes,
      edges: record.afterRerun.edges,
      header: record.afterRerun.header,
      stepId: record.afterRerunStepId,
    });
    await scrollEvidenceIntoView();
    const savedN = record.savedConfig ? JSON.parse(record.savedConfig).n : null;
    record.savedN = savedN;
    record.status =
      record.beforeSave.nodes === 4 &&
      record.afterRerun.nodes === 10 &&
      savedN === 4 &&
      record.afterRerunIndex >= 0
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'stdinStale') {
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    const range = q('.playerbar__timeline input[type="range"]');
    if (range) await seek(Number(range.max));
    await waitFor(() => consoleText().includes('7'), 8000);
    const opened = await openStdinPanel();
    record.before = { console: consoleText(), stdin: stdinValue(), chips: chipTexts(), opened };
    log('运行完成，打开输入面板', record.before);
    const typed = setStdinValue('10 20');
    await wait(400);
    record.after = { console: consoleText(), stdin: stdinValue(), chips: chipTexts(), persisted: persistedStdin(), typed };
    log('运行后修改输入', record.after);
    record.status =
      record.before.console === '7' &&
      record.after.console === '7' &&
      record.after.persisted === '10 20' &&
      record.after.chips.some((item) => /输入已修改/.test(item))
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'stdinRestart') {
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    const range = q('.playerbar__timeline input[type="range"]');
    if (range) await seek(Number(range.max));
    await waitFor(() => consoleText().includes('30'), 8000);
    const opened = await openStdinPanel();
    record.view = { console: consoleText(), stdin: stdinValue(), chips: chipTexts(), opened, persisted: persistedStdin() };
    log('重启后直接运行（无注入）', record.view);
    record.status = record.view.console === '30' && record.view.stdin === '10 20' ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'weighted') {
    // 课程页在挂载时就请求引擎，宿主未就绪会失败；等不到绑定就再点一次运行。
    if (!(await waitFor(() => q('.binding-evidence'), 9000))) {
      const clicked = clickButton(/^运行$/);
      log('引擎未就绪，重新点击运行', { clicked });
      await waitFor(() => q('.binding-evidence'), 15000);
    }
    await wait(400);
    const range = q('.playerbar__timeline input[type="range"]');
    const max = range ? Number(range.max) : 0;
    let best = null;
    for (let candidate = max - 1; candidate >= 0; candidate -= 1) {
      await seek(candidate);
      const current = measure();
      if (current.nodes === config.need.nodes && current.edges === config.need.edges) {
        best = { candidate, current };
        break;
      }
    }
    record.view = best ? best.current : measure();
    record.visibleIndex = best ? best.candidate : -1;
    record.edgeLabelTexts = (record.view.edgeLabels ?? []).slice().sort();
    record.arrowMarkers = qa('.binding-evidence__scene .scene-edge').filter((path) => path.getAttribute('marker-end')).length;
    log('定位到 3 点 3 边带权图', {
      visibleIndex: record.visibleIndex,
      stepId: (record.view.footer.match(/step [^ ]*:(\\d+)/) || [])[1] ?? null,
      edgeLabels: record.edgeLabelTexts,
      arrowMarkers: record.arrowMarkers,
    });
    await scrollEvidenceIntoView();
    record.status = record.edgeLabelTexts.join(',') === '10,15,30' && record.arrowMarkers === 0 ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'copy') {
    await waitFor(() => q('.playerbar__timeline input[type="range"]'), 15000);
    await wait(600);
    await seek(0);
    record.view = measure();
    log('回到第 0 步观察未声明报错', { error: record.view.error, header: record.view.header });
    await scrollEvidenceIntoView();
    record.status = /尚未声明或已退出作用域/.test(record.view.error) ? 'ok' : 'missing';
    return record;
  }

  await waitFor(() => q('.binding-evidence') || q('.binding-evidence--error'), 15000);
  await wait(500);

  if (config.flow === 'saveRerun') {
    const target = await seekToTwoFrames();
    record.beforeSave = measure();
    record.targetVisibleIndex = target;
    log('定位到两帧同名变量共存的步', {
      visibleIndex: target,
      nodes: record.beforeSave.nodes,
      error: record.beforeSave.error,
      header: record.beforeSave.header,
    });

    if (!clickButton(/保存结构配置/)) {
      log('找不到保存结构配置按钮');
      record.status = 'missing';
      return record;
    }
    await wait(600);
    const storedKey = Object.keys(localStorage).find((key) => key.startsWith('codeverse:binding:'));
    record.savedConfig = storedKey ? localStorage.getItem(storedKey) : null;
    record.savedConfigHasIdentity = Boolean(record.savedConfig && /variableBindingId/.test(record.savedConfig));
    record.afterSave = measure();
    log('保存结构配置', {
      text: storedKey ? JSON.parse(record.savedConfig) : null,
      nodes: record.afterSave.nodes,
      error: record.afterSave.error,
      hasIdentity: record.savedConfigHasIdentity,
    });

    if (!clickButton(/^运行$/)) {
      log('找不到运行按钮');
      record.status = 'missing';
      return record;
    }
    log('点击运行（保存配置后重跑）');
    await waitFor(() => q('.binding-evidence') && (q('.binding-evidence__scene') || q('.binding-evidence--error')), 15000);
    await wait(900);
    await seek(target);
    record.afterRerun = measure();
    record.afterRerunStepId = (record.afterRerun.footer.match(/step [^ ]*:(\\d+)/) || [])[1] ?? null;
    log('重跑后同一步的绑定结果', {
      nodes: record.afterRerun.nodes,
      error: record.afterRerun.error,
      header: record.afterRerun.header,
      stepId: record.afterRerunStepId,
    });
    await scrollEvidenceIntoView();
    record.status =
      record.beforeSave.nodes === 2 &&
      record.afterRerun.nodes === 2 &&
      !record.afterRerun.error &&
      record.savedConfigHasIdentity
        ? 'ok'
        : 'missing';
    return record;
  }

  // fallback / ambiguous：配置来自注入，先停到能区分两种结果的步再观察
  if (config.flow === 'fallback') {
    record.visibleIndex = await seekToNodes(2);
  } else {
    record.visibleIndex = await seekToTwoFrames();
  }
  record.view = measure();
  log('配置解析结果', {
    visibleIndex: record.visibleIndex,
    header: record.view.header,
    nodes: record.view.nodes,
    error: record.view.error,
    warnings: record.view.warnings,
  });
  await scrollEvidenceIntoView();
  if (config.flow === 'fallback') {
    record.status = record.view.nodes === 2 && record.view.warnings.some((item) => /按变量名唯一回退/.test(item)) ? 'ok' : 'missing';
  } else {
    record.status = /请重新选择结构后保存配置/.test(record.view.error) ? 'ok' : 'missing';
  }
  return record;
};

return run();
`;

function storagePayload(testCase) {
  const storage = { ...(testCase.storage ?? {}), 'codeverse:editor-guide-v1': 'done' };
  if (testCase.project) {
    const project = {
      name: testCase.project.name,
      language: 'cpp',
      entryId: 'main.cpp',
      files: [{ id: 'main.cpp', path: 'main.cpp', source: testCase.project.source }],
      stdin: testCase.project.stdin ?? '',
    };
    storage['codeverse:project'] = JSON.stringify({
      state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
      version: 2,
    });
    if (testCase.binding) {
      storage[`codeverse:binding:${testCase.project.name}:main.cpp`] = JSON.stringify(testCase.binding);
    }
  }
  return { storage, query: testCase.query };
}

let failures = 0;
const results = [];
const only = process.env.S2_01_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, {
    flow: testCase.flow,
    need: testCase.need ?? null,
    projectName: testCase.projectName ?? null,
  }));
  const args = [
    '.',
    '--smoke',
    `--smoke-out=${out}`,
    '--smoke-wait=2600',
    `--user-data-dir=${profileDir}`,
    `--smoke-query=${testCase.query}`,
    `--smoke-project=${payloadPath}`,
    `--smoke-script=${scriptPath}`,
  ];
  console.log(`[s2-01] ${testCase.file}`);
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(electronBinary, args, { cwd: root, stdio: 'inherit', env, timeout: 180000 });
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s2-01] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-01] 未达到预期: ${testCase.file} (${JSON.stringify({
      nodes: record?.view?.nodes ?? record?.afterRerun?.nodes,
      error: record?.view?.error ?? record?.afterRerun?.error,
      warnings: record?.view?.warnings,
    })})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-01-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      /** 隔离 user-data-dir：证明本批证据没有使用真实用户数据 */
      profile: profileDir,
      savedConfig: item.record.savedConfig ?? null,
      savedConfigHasIdentity: item.record.savedConfigHasIdentity ?? null,
      beforeSave: item.record.beforeSave ? { nodes: item.record.beforeSave.nodes, error: item.record.beforeSave.error } : null,
      afterSave: item.record.afterSave ? { nodes: item.record.afterSave.nodes, error: item.record.afterSave.error } : null,
      afterRerun: item.record.afterRerun
        ? { nodes: item.record.afterRerun.nodes, error: item.record.afterRerun.error, stepId: item.record.afterRerunStepId }
        : null,
      view: item.record.view,
      visibleIndex: item.record.visibleIndex ?? item.record.targetVisibleIndex ?? null,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-01] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-01] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-01] 全部 ${results.length} 张完成 → docs/`);
