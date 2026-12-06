/**
 * S2-02 运行快照与模式的 UI 证据。
 *
 * 覆盖：
 * - 动画运行的结果归属（运行方式 · runId · 输入字符数 · 步数）与再次运行换 runId。
 * - 运行后修改“结构配置”→ 芯片提示“结构配置已修改 · 请重新运行”。
 * - 真实 g++ 分支：徽章“真实 g++ · 无动画”、编译运行的归属、成功输出不出现轨迹步数。
 * - 真实编译错误：诊断带 file:line:col，语法问题芯片，结果仍标注“无动画”。
 *
 * 隔离：独立临时 user-data-dir + 注入式工程/输入；渲染进程真实点击。运行：
 *   pnpm build && node scripts/s2-02-shots.mjs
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
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-s2-02-'));
const profileDir = path.join(os.tmpdir(), `codeverse-s2-02-${process.pid}`);

const sumProgram = `#include <iostream>
using namespace std;
int main(){
  int n, m;
  cin >> n >> m;
  cout << n + m << endl;
}`;

/** 有 root 树变量：用于“保存结构配置”后触发配置变更提示。 */
const treeProgram = `#include <iostream>
using namespace std;
struct Node { int val; Node *left; Node *right; };
int main(){
  Node *root = new Node(); root->val = 1; root->left = nullptr; root->right = nullptr;
  cout << root->val << endl;
}`;

/** class 触发“需要真实编译器”分支；g++ 能正常编译运行。 */
const realProgram = `#include <iostream>
using namespace std;
class Acc { public: int v; Acc() : v(0) {} };
int main(){
  int n;
  cin >> n;
  Acc a;
  a.v = n * 2;
  cout << a.v << endl;
}`;

/** 语法错误 + class：走真实分支，g++ 报错带行列号。 */
const brokenProgram = `#include <iostream>
using namespace std;
class Broken { public: int v; };
int main(){
  int a = ;
  cout << a << endl;
}`;

const CASES = [
  {
    file: 's2-02-run-attribution.png',
    label: 'S2-02 动画运行的结果归属',
    query: 'route=editor&autorun=1',
    flow: 'animateAttribution',
    project: { name: 'S2-02 归属', source: sumProgram, stdin: '4 3\n' },
  },
  {
    file: 's2-02-stale-config.png',
    label: 'S2-02 运行后改结构配置：旧结果提示过期',
    query: 'route=editor&autorun=1',
    flow: 'configStale',
    project: { name: 'S2-02 配置过期', source: treeProgram, stdin: '' },
  },
  {
    file: 's2-02-clear-on-switch.png',
    label: 'S2-02 运行后切换语言：结果归属一起清空',
    query: 'route=editor&autorun=1',
    flow: 'clearOnSwitch',
    project: { name: 'S2-02 清空归属', source: sumProgram, stdin: '4 3\n' },
  },
  {
    file: 's2-02-mode-real.png',
    label: 'S2-02 真实 g++ 分支：无动画、结果归属',
    query: 'route=editor&autorun=1',
    flow: 'realMode',
    project: { name: 'S2-02 真实编译', source: realProgram, stdin: '21\n' },
  },
  {
    file: 's2-02-compile-error.png',
    label: 'S2-02 真实编译错误定位',
    query: 'route=editor&autorun=1',
    flow: 'compileError',
    project: { name: 'S2-02 编译错误', source: brokenProgram, stdin: '' },
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });

const chips = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
const consoleMeta = () => q('.editor-console__meta')?.textContent?.trim() ?? '';
const consoleTitle = () => q('.editor-console header > span')?.textContent?.trim() ?? '';
const consoleText = () => q('.editor-console pre')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';
const runIdFromMeta = () => (consoleMeta().match(/((?:edit|compile)-[a-z0-9-]+)/) || [])[1] ?? null;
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
const seekEnd = async () => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(range, String(range.max));
  range.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(400);
  return true;
};

const run = async () => {
  await wait(800);

  if (config.flow === 'animateAttribution') {
    await waitFor(() => Boolean(q('.playerbar__timeline input[type="range"]')), 15000);
    await seekEnd();
    record.first = { meta: consoleMeta(), runId: runIdFromMeta(), chips: chips(), output: consoleText() };
    log('首次动画运行', record.first);

    // 再次运行：runId 必须变化
    if (!clickButton(/^运行$/)) {
      log('找不到运行按钮');
      record.status = 'missing';
      return record;
    }
    await waitFor(() => runIdFromMeta() && runIdFromMeta() !== record.first.runId, 15000);
    await seekEnd();
    record.second = { meta: consoleMeta(), runId: runIdFromMeta(), chips: chips(), output: consoleText() };
    log('再次运行', record.second);
    record.status =
      record.first.runId && record.second.runId && record.first.runId !== record.second.runId &&
      /动画 edit-.+ · 输入 4 字符 · \\d+ 步/.test(record.first.meta)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'configStale') {
    await waitFor(() => Boolean(q('.binding-evidence')), 15000);
    // 停在 root 还在作用域的那一步，保存配置后截图里能看到树，而不是“尚未声明”。
    let target = -1;
    const range = q('.playerbar__timeline input[type="range"]');
    if (range) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      for (let candidate = Number(range.max) - 1; candidate >= 0; candidate -= 1) {
        setter.call(range, String(candidate));
        range.dispatchEvent(new Event('input', { bubbles: true }));
        await wait(120);
        if (q('.binding-evidence__scene') && !/尚未声明|找不到/.test(q('.binding-evidence')?.textContent ?? '')) {
          target = candidate;
          break;
        }
      }
    }
    await wait(300);
    record.bindingIndex = target;
    record.before = { chips: chips(), meta: consoleMeta() };
    if (!clickButton(/保存结构配置/)) {
      log('找不到保存结构配置按钮');
      record.status = 'missing';
      return record;
    }
    await wait(700);
    record.after = { chips: chips(), meta: consoleMeta() };
    log('运行后保存结构配置', { before: record.before.chips, after: record.after.chips, bindingIndex: target });
    record.status = record.after.chips.some((item) => /结构配置已修改/.test(item)) ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'clearOnSwitch') {
    // 运行后切换语言/载入模板：旧结果（轨迹 + 归属行）必须一起消失，不能残留
    await waitFor(() => Boolean(q('.editor-console__meta')), 15000);
    record.before = { meta: consoleMeta(), chips: chips(), hasTrace: Boolean(q('.playerbar__timeline input[type="range"]')) };
    log('运行后（切走前）', record.before);
    const languageButton = qa('button').find((item) => item.textContent.trim() === 'C');
    if (!languageButton) {
      log('找不到 C 语言按钮');
      record.status = 'missing';
      return record;
    }
    languageButton.click();
    await wait(1200);
    record.after = {
      meta: consoleMeta(),
      hasMeta: Boolean(q('.editor-console__meta')),
      chips: chips(),
      output: consoleText(),
      rangeMax: Number(q('.playerbar__timeline input[type="range"]')?.max ?? '0'),
    };
    log('切到 C 语言后', record.after);
    record.status =
      record.before.meta !== '' && record.after.hasMeta === false && record.after.rangeMax === 0 &&
      !record.after.chips.some((item) => /已生成|已修改/.test(item))
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'realMode' || config.flow === 'compileError') {
    await wait(600);
    record.modeChips = chips();
    log('编辑器的运行方式徽章', { chips: record.modeChips });
    if (!clickButton(/编译运行/)) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    await waitFor(() => consoleTitle().includes('REAL C++'), 30000);
    await wait(1200);
    record.result = {
      title: consoleTitle(),
      meta: consoleMeta(),
      runId: runIdFromMeta(),
      output: consoleText().slice(0, 400),
      chips: chips(),
    };
    log(config.flow === 'realMode' ? '真实编译运行成功' : '真实编译失败', record.result);
    if (config.flow === 'realMode') {
      record.status =
        record.modeChips.some((item) => item === '真实 g++ · 无动画') &&
        /真实 g\\+\\+ compile-/.test(record.result.meta) &&
        !/步/.test(record.result.meta) &&
        /编译并运行成功/.test(record.result.output) &&
        /42/.test(record.result.output)
          ? 'ok'
          : 'missing';
    } else {
      record.status =
        /main\\.cpp:\\d+:\\d+ error:/.test(record.result.output) &&
        record.result.chips.some((item) => /语法问题/.test(item)) &&
        /无动画/.test(record.result.meta)
          ? 'ok'
          : 'missing';
    }
    return record;
  }

  record.status = 'missing';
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
    stdin: testCase.project.stdin ?? '',
  };
  return {
    storage: {
      'codeverse:project': JSON.stringify({
        state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
        version: 2,
      }),
      'codeverse:guide-seen': '1',
    },
    query: testCase.query,
  };
}

let failures = 0;
const results = [];
const only = process.env.S2_02_ONLY;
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
    projectName: testCase.project.name,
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
  console.log(`[s2-02] ${testCase.file}`);
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(electronBinary, args, { cwd: root, stdio: 'inherit', env, timeout: 180000 });
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s2-02] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-02] 未达到预期: ${testCase.file} (${JSON.stringify(record?.result ?? record?.after ?? record?.second ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-02-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      profile: profileDir,
      first: item.record.first ?? null,
      second: item.record.second ?? null,
      before: item.record.before ?? null,
      after: item.record.after ?? null,
      modeChips: item.record.modeChips ?? null,
      result: item.record.result ?? null,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-02] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-02] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-02] 全部 ${results.length} 张完成 → docs/`);
