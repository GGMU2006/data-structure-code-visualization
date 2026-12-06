/**
 * S2-05：≥10 轮“运行 / 取消 / 重跑”压力观察。
 *
 * 每轮都是一个独立的 Electron 进程：注入同一工程 → 编译运行死循环程序 → 点停止取消 →
 * 记录取消耗时与主进程 taskkill 日志 → 进程表核对 program.exe / g++.exe 残留。
 * 10 轮各自独立，等于 10 次启动/取消/退出，便于观察 worker 与子进程是否泄漏。
 *
 * 运行：pnpm build && node scripts/s2-05-rounds.mjs
 */

import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { makeRunDirs } from './_evidenceTmp.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electronBinary = require('electron');
const outDir = path.join(root, 'docs');
const { workDir, profileDir } = makeRunDirs('s2-05-rounds');

const ROUNDS = Number(process.env.S2_05_ROUNDS ?? 10);

const loopProgram = `#include <stdio.h>
int main(){
  int i = 0;
  while (1) { i = i + 1; }
  return 0;
}`;

/** 编译阶段取消用的大源码：g++ 解析需要 1s 以上 */
const bigSource = [
  ...Array.from({ length: 6000 }, (_, index) => `int f${index}(int x){ return x + ${index}; }`),
  'int main(){ int s = 0;',
  ...Array.from({ length: 60 }, (_, index) => `  s += f${index * 100}(1);`),
  '  return s;',
  '}',
].join('\n');

const countProcess = (name) => {
  const result = spawnSync('tasklist', ['/FI', `IMAGENAME eq ${name}`, '/NH'], { encoding: 'utf8', windowsHide: true });
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (/No tasks|没有运行的任务/i.test(text)) return 0;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (text.match(new RegExp(escaped, 'gi')) ?? []).length;
};

/** 统计 Electron utility 进程里的 engine-host 数量（提示词要求观察 worker 是否退出） */
const countEngineHost = () => {
  const result = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      "Get-CimInstance Win32_Process -Filter \"Name='electron.exe'\" | Where-Object { $_.CommandLine -match 'engine-host' } | Measure-Object | Select-Object -ExpandProperty Count",
    ],
    { encoding: 'utf8', windowsHide: true },
  );
  return Number(String(result.stdout ?? '').trim()) || 0;
};

const RENDERER_SCRIPT = (round, mode) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const record = { round: ${round}, mode: "${mode}", operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 20000, interval = 100) => {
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
const consoleText = () => q('.editor-console pre')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';

const run = async () => {
  await wait(900);
  const clicked = clickButton(/^编译运行$/);
  const started = await waitFor(() => /正在调用 g\\+\\+/.test(consoleText()), 20000);
  await wait(${mode === 'compilePhase' ? 400 : 700});
  const cancelAt = Date.now();
  const stopped = clickButton(/^停止$/);
  const finished = await waitFor(() => !/正在调用 g\\+\\+/.test(consoleText()), 15000);
  await wait(500);
  record.roundResult = {
    clicked,
    started,
    stopped,
    finished,
    elapsedMs: Date.now() - cancelAt,
    console: consoleText().slice(0, 120),
  };
  log('本轮结果', record.roundResult);
  record.status = clicked && started && stopped && finished && record.roundResult.elapsedMs < 6000 ? 'ok' : 'missing';
  return record;
};

return run();
`;

const storagePayload = (mode) => {
  const project = {
    name: 'S2-05 十轮观察',
    language: 'cpp',
    entryId: 'main.cpp',
    files: [{ id: 'main.cpp', path: 'main.cpp', source: mode === 'compilePhase' ? bigSource : loopProgram }],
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
    query: 'route=editor&autorun=1',
  };
};

const rounds = [];
let failures = 0;
for (let round = 1; round <= ROUNDS; round += 1) {
  const mode = round > ROUNDS - 3 ? 'compilePhase' : 'programPhase';
  const out = path.join(outDir, round === ROUNDS ? 's2-05-rounds.png' : `s2-05-round-${round}.png`);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, 'round.storage.json');
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(mode), null, 2));
  const scriptPath = path.join(workDir, `round-${round}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(round, mode));
  const before = { program: countProcess('program.exe'), cpp: countProcess('g++.exe'), engineHost: countEngineHost() };
  const env = { ...process.env, NODE_ENV: 'production', CODEVERSE_COMPILE_TMP: workDir };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(
    electronBinary,
    [
      '.',
      '--smoke',
      `--smoke-out=${out}`,
      '--smoke-wait=2200',
      `--user-data-dir=${profileDir}`,
      `--smoke-query=route=editor&autorun=1`,
      `--smoke-project=${payloadPath}`,
      `--smoke-script=${scriptPath}`,
    ],
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env, timeout: 120000 },
  );
  const mainOut = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const compileLog = mainOut.split(/\r?\n/).filter((line) => line.includes('[compile]'));
  if (process.env.S2_05_DEBUG === '1') console.log(mainOut.slice(-3000));
  await new Promise((resolve) => setTimeout(resolve, 800));
  const after = { program: countProcess('program.exe'), cpp: countProcess('g++.exe'), engineHost: countEngineHost() };
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  const ok =
    result.status === 0 &&
    record?.status === 'ok' &&
    compileLog.some((line) => /taskkill pid=\d+ status=0/.test(line)) &&
    after.program === 0;
  if (!ok) failures += 1;
  rounds.push({
    round,
    mode,
    ok,
    exit: result.status,
    record: record?.roundResult ?? null,
    compileLog,
    processes: { before, after },
  });
  console.log(
    `[s2-05-rounds] 第 ${round}/${ROUNDS} 轮(${mode}) ${ok ? 'ok' : 'FAIL'} elapsed=${record?.roundResult?.elapsedMs ?? '-'}ms ` +
      `before=${before.program}/${before.cpp}/engine:${before.engineHost} after=${after.program}/${after.cpp}/engine:${after.engineHost} ` +
      `log=${compileLog.join('|') || '(none)'}`,
  );
}

const summaryPath = path.join(outDir, 's2-05-rounds-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    {
      rounds: ROUNDS,
      okRounds: rounds.filter((item) => item.ok).length,
      profile: profileDir,
      compileTemp: workDir,
      details: rounds,
    },
    null,
    2,
  ),
);
console.log(`[s2-05-rounds] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-05-rounds] ${failures} 轮未达到预期`);
  process.exit(1);
}
