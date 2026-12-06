/**
 * S2-03（U3）三入口播放交互证据：前进 / 后退 / 关键帧 / 回到开头 / 拖动到末步 / 切换面板。
 *
 * 每个入口都记录点击后的播放计数（visibleIndex+1 / total），并核对：
 * 前进递增、后退回退 1、回到开头为 0001、拖到末步等于 total、面板可切换。
 *
 * 运行：pnpm build && node scripts/s2-03-playback-shots.mjs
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
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-s2-03-playback-'));
const profileDir = path.join(os.tmpdir(), `codeverse-s2-03-playback-${process.pid}`);

const GRAPH_INPUT = '4 3\n0 1 1\n1 2 1\n0 2 1';
const TREE_INPUT = '1 2 3\n1 2\n1 3';

const CASES = [
  {
    file: 's2-03-play-course.png',
    label: 'S2-03 课程入口播放交互',
    query: 'route=algorithm&id=graph/adj-matrix',
    click: '运行',
    storage: { 'codeverse:algo-input:graph/adj-matrix': GRAPH_INPUT },
  },
  {
    file: 's2-03-play-problem.png',
    label: 'S2-03 题库入口播放交互',
    query: 'route=problems&focus=eoj-1816',
    click: '用本题代码生成动画',
  },
  {
    file: 's2-03-play-editor.png',
    label: 'S2-03 编辑器入口播放交互',
    query: 'route=editor&algo=graph/adj-matrix&autorun=1',
    storage: { 'codeverse:algo-input:graph/adj-matrix': GRAPH_INPUT },
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 20000, interval = 200) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};
const clickExact = (text) => {
  const button = qa('button').find((item) => item.textContent.trim() === text);
  if (!button) return false;
  button.click();
  return true;
};
const clickByTitle = (prefix) => {
  const button = qa('button').find((item) => (item.getAttribute('title') ?? '').startsWith(prefix));
  if (!button) return false;
  button.click();
  return true;
};
const counter = () => q('.playerbar__counter')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';
const indexOf = () => Number((counter().match(/^(\\d+)/) ?? [])[1] ?? NaN);
const totalOf = () => Number((counter().match(/\\/\\s*(\\d+)$/) ?? [])[1] ?? NaN);
const seek = async (index) => {
  const range = q('.playerbar__timeline input[type="range"]');
  if (!range) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(range, String(index));
  range.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(350);
  return true;
};
const panelOptions = () => qa('.viz-panel-select option').map((item) => ({ value: item.value, label: item.textContent.trim() }));
const setPanel = async (value) => {
  const select = q('.viz-panel-select');
  if (!select) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
  setter.call(select, value);
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await wait(500);
  return true;
};

const run = async () => {
  await wait(900);
  if (config.click) {
    await waitFor(() => qa('button').some((item) => item.textContent.trim() === config.click), 12000);
    clickExact(config.click);
  }
  await waitFor(() => Boolean(q('.playerbar__counter')), 25000);
  await wait(900);
  record.start = { counter: counter(), total: totalOf() };
  log('起点', record.start);

  const steps = [];
  for (let i = 0; i < 3; i += 1) {
    clickByTitle('下一步');
    await wait(300);
    steps.push(counter());
  }
  record.next = steps;
  log('连点三次下一步', { counters: steps });

  clickByTitle('上一步');
  await wait(300);
  record.prev = counter();
  log('点一次上一步', { counter: record.prev });

  const beforeKeyframe = indexOf();
  clickByTitle('下一个关键帧');
  await wait(400);
  record.keyframe = { before: beforeKeyframe, after: indexOf(), counter: counter() };
  log('跳到下一个关键帧', record.keyframe);

  clickByTitle('回到开头');
  await wait(400);
  record.reset = counter();
  log('回到开头', { counter: record.reset });

  const total = totalOf();
  await seek(total - 1);
  record.end = { counter: counter(), total };
  log('拖到末步', record.end);

  const options = panelOptions();
  record.panelOptions = options;
  let panelSwitched = false;
  if (options.length > 1) {
    panelSwitched = await setPanel(options[1].value);
  }
  record.panel = { options, switched: panelSwitched, selected: q('.viz-panel-select')?.value ?? null };
  log('切换面板', record.panel);

  const nextOk = steps.every((value, i) => Number(value.split(' ')[0]) === Number(record.start.counter.split(' ')[0]) + i + 1);
  record.pass =
    record.start.total > 3 &&
    nextOk &&
    Number(record.prev.split(' ')[0]) === Number(record.start.counter.split(' ')[0]) + 2 &&
    Number(record.reset.split(' ')[0]) === 1 &&
    record.end.counter.startsWith(String(total).padStart(4, '0')) &&
    (options.length < 2 || (panelSwitched && record.panel.selected === options[1].value));
  record.status = record.pass ? 'ok' : 'missing';
  return record;
};

return run();
`;

function storagePayload(testCase) {
  const storage = {
    'codeverse:guide-seen': '1',
    ...(testCase.storage ?? {}),
  };
  return { storage, query: testCase.query };
}

let failures = 0;
const results = [];
const only = process.env.S2_03_PLAY_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, { click: testCase.click ?? null }));
  console.log(`[s2-03-play] ${testCase.file}`);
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
    console.error(`[s2-03-play] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-03-play] 未达到预期: ${testCase.file} (${JSON.stringify(record?.operations ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-03-playback-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      status: item.record.status,
      profile: profileDir,
      start: item.record.start,
      next: item.record.next,
      prev: item.record.prev,
      keyframe: item.record.keyframe,
      reset: item.record.reset,
      end: item.record.end,
      panel: item.record.panel,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-03-play] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-03-play] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-03-play] 全部 ${results.length} 张完成 → docs/`);
