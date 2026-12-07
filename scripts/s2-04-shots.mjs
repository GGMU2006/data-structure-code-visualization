/**
 * S2-04 预算与完成状态的 UI 证据（单例）：
 * 超过编辑器动画录制预算（5000 步）的程序 → 状态条显示“轨迹截断 / 步骤录制预算 / 已录制 N 步 ·
 * 最后录制步 #k”，点“查看完整输出”后 OUTPUT 切到“OUTPUT · 完整执行”并显示完整 stdout。
 *
 * 运行：pnpm build && node scripts/s2-04-shots.mjs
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
const { workDir, profileDir } = makeRunDirs('s2-04');


/** 5000 次循环、每次一步写入 → 超过编辑器动画录制预算，但执行会正常结束。 */
const longProgram = `#include <iostream>
using namespace std;
int main(){
  int sum = 0;
  for (int i = 1; i <= 5000; i++) { sum += i; }
  cout << sum << endl;
}`;

/** 每次循环输出 2000 字节、1000 次 = 2MB：只有 stdout 超预算，录制步数远低于 5000。 */
/** 重循环：配合证据脚本把 timeMs 调小，验证“运行时间预算”超时。 */
const heavyProgram = `int main(){
  long s = 0;
  for (int i = 0; i < 2000000; i++) { for (int j = 0; j < 20; j++) s += i + j; }
  return 0;
}`;

/** 无限递归：触发调用深度预算。 */
const depthProgram = `int main(){
  int a[2] = {1, 2};
  int x = a[2];
  return x;
}`;
const noisyProgram = `#include <stdio.h>
int main(){
  for (int i = 0; i < 1000; i++) printf("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
  return 0;
}`;

const CASES = [
  {
    file: 's2-04-truncated.png',
    label: 'S2-04 录制截断状态与完整输出入口',
    query: 'route=editor&autorun=1',
    flow: 'truncated',
    project: { name: 'S2-04 录制预算', source: longProgram },
  },
  {
    file: 's2-04-output-truncated.png',
    label: 'S2-04 stdout 超过输出字节预算',
    query: 'route=editor&autorun=1',
    flow: 'outputTruncated',
    project: { name: 'S2-04 输出预算', source: noisyProgram },
  },
  {
    file: 's2-04-time-limit.png',
    label: 'S2-04 超时（运行时间预算）',
    query: 'route=editor',
    flow: 'timeLimit',
    project: { name: 'S2-04 超时', source: heavyProgram },
  },
  {
    file: 's2-04-run-error.png',
    label: 'S2-04 运行时错误（数组下标越界）',
    query: 'route=editor&autorun=1',
    flow: 'runtimeError',
    project: { name: 'S2-04 运行时错误', source: depthProgram },
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 20000, interval = 250) => {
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
const statusText = () => q('.trace-status')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';
const consoleTitle = () => q('.editor-console header > span')?.textContent?.trim() ?? '';
const consoleText = () => q('.editor-console pre')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';

const run = async () => {
  await wait(800);
  if (config.flow === 'timeLimit') {
    window.__CODEVERSE_EVIDENCE__ = true;
    window.__CODEVERSE_EDITOR_LIMITS__ = { maxTraceSteps: 5000000, maxTraceBytes: 64 * 1024 * 1024, maxExecSteps: 20000000, timeMs: 200 };
    await waitFor(() => qa('button').some((item) => item.textContent.trim() === '运行'), 20000);
    clickButton(/^运行$/);
    await waitFor(() => Boolean(q('.trace-status')) || Boolean(q('.editor-console__errorline')), 20000);
    await wait(900);
    record.limit = {
      hook: { evidence: Boolean(window.__CODEVERSE_EVIDENCE__), limits: window.__CODEVERSE_EDITOR_LIMITS__ ?? null },
      statusText: statusText(),
      title: consoleTitle(),
      error: q('.editor-console__errorline')?.textContent?.trim() ?? '',
      hasStatus: Boolean(q('.trace-status')),
    };
    const clicked = clickButton(/查看保留输出/);
    await wait(700);
    record.limit.afterView = { clicked, title: consoleTitle() };
    log('时间预算超时后的状态', record.limit);
    record.status =
      record.limit.hasStatus &&
      /轨迹截断|执行未完成/.test(record.limit.statusText) &&
      /运行时间预算/.test(record.limit.statusText) &&
      clicked &&
      /未跑完/.test(record.limit.afterView.title)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'runtimeError') {
    await waitFor(() => Boolean(q('.player__error')) || Boolean(q('.trace-status')), 25000);
    await wait(900);
    record.limit = {
      statusText: statusText(),
      title: consoleTitle(),
      errorCard: q('.player__error')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      chips: qa('.editor-toolbar .chip').map((node) => node.textContent.trim()),
    };
    const clicked = clickButton(/查看保留输出/);
    await wait(700);
    record.limit.afterView = { clicked, title: consoleTitle() };
    log('运行时错误后的状态', record.limit);
    record.status =
      /执行未完成/.test(record.limit.statusText) &&
      /运行出错/.test(record.limit.errorCard) &&
      /数组下标越界/.test(record.limit.errorCard) &&
      clicked &&
      /未跑完/.test(record.limit.afterView.title)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'outputTruncated') {
    await waitFor(() => /输出截断/.test(statusText()), 30000);
    await wait(600);
    record.before = {
      text: statusText(),
      hasStatus: Boolean(q('.trace-status')),
      title: consoleTitle(),
      outputLength: consoleText().length,
    };
    log('stdout 截断后的状态条', record.before);
    const clicked = clickButton(/查看保留输出/);
    await wait(800);
    record.after = {
      clicked,
      title: consoleTitle(),
      outputLength: consoleText().length,
      backButton: qa('button').some((item) => item.textContent.trim() === '返回逐步输出'),
    };
    log('查看保留输出后', record.after);
    record.pass =
      /轨迹截断/.test(record.before.text) &&
      /输出字节预算/.test(record.before.text) &&
      /stdout 也已截断/.test(record.before.text) &&
      clicked &&
      record.after.title.includes('已保留输出（截断）') &&
      record.after.outputLength === 1000000 &&
      record.after.backButton;
    record.status = record.pass ? 'ok' : 'missing';
    return record;
  }

  await waitFor(() => Boolean(q('.trace-status')) || Boolean(q('.playerbar__timeline input[type="range"]')), 25000);
  await wait(1200);
  record.before = {
    text: statusText(),
    hasStatus: Boolean(q('.trace-status')),
    recorded: q('.trace-status__recorded')?.textContent?.trim() ?? '',
    title: consoleTitle(),
    output: consoleText().slice(0, 80),
  };
  log('截断后的状态条与输出标题', record.before);
  const toggled = clickButton(/查看完整输出/);
  await wait(700);
  record.afterToggle = {
    toggled,
    title: consoleTitle(),
    output: consoleText().slice(0, 120),
    backButton: qa('button').some((item) => item.textContent.trim() === '返回逐步输出'),
  };
  log('查看完整输出后', record.afterToggle);
  record.pass =
    record.before.hasStatus &&
    /轨迹截断/.test(record.before.text) &&
    /步骤录制预算/.test(record.before.text) &&
    /已录制\\s*5000\\s*步/.test(record.before.text) &&
    /最后录制步 #4999/.test(record.before.text) &&
    record.afterToggle.title.includes('完整执行') &&
    /12502500/.test(record.afterToggle.output) &&
    record.afterToggle.backButton;
  record.status = record.pass ? 'ok' : 'missing';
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
    },
    query: testCase.query,
  };
}

let failures = 0;
const results = [];
const only = process.env.S2_04_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, { flow: testCase.flow }));
  console.log(`[s2-04] ${testCase.file}`);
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
    console.error(`[s2-04] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-04] 未达到预期: ${testCase.file} (${JSON.stringify(record?.afterToggle ?? record ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-04-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      profile: profileDir,
      statusLine: item.record.before ?? null,
      afterToggle: item.record.afterToggle,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-04] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-04] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-04] 全部 ${results.length} 张完成 → docs/`);
