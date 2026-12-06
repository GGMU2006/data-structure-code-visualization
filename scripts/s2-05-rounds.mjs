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

const countProcess = (name) => {
  const result = spawnSync('tasklist', ['/FI', `IMAGENAME eq ${name}`, '/NH'], { encoding: 'utf8', windowsHide: true });
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (/No tasks|没有运行的任务/i.test(text)) return 0;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (text.match(new RegExp(escaped, 'gi')) ?? []).length;
};

const RENDERER_SCRIPT = (round) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const record = { round: ${round}, operations: [] };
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
  await wait(700);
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

const storagePayload = () => {
  const project = {
    name: 'S2-05 十轮观察',
    language: 'cpp',
    entryId: 'main.cpp',
    files: [{ id: 'main.cpp', path: 'main.cpp', source: loopProgram }],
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
  const out = path.join(outDir, round === ROUNDS ? 's2-05-rounds.png' : `s2-05-round-${round}.png`);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, 'round.storage.json');
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(), null, 2));
  const scriptPath = path.join(workDir, `round-${round}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(round));
  const before = { program: countProcess('program.exe'), cpp: countProcess('g++.exe') };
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
  await new Promise((resolve) => setTimeout(resolve, 800));
  const after = { program: countProcess('program.exe'), cpp: countProcess('g++.exe') };
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  const ok =
    result.status === 0 &&
    record?.status === 'ok' &&
    compileLog.some((line) => /taskkill pid=\d+ status=0/.test(line)) &&
    after.program === 0;
  if (!ok) failures += 1;
  console.log(
    `[s2-05-rounds] 第 ${round}/${ROUNDS} 轮 ${ok ? 'ok' : 'FAIL'} elapsed=${record?.roundResult?.elapsedMs ?? '-'}ms ` +
      `before=${before.program}/${before.cpp} after=${after.program}/${after.cpp} log=${compileLog.join('|') || '(none)'}`,
  );
  rounds.push({
    round,
    ok,
    exit: result.status,
    record: record?.roundResult ?? null,
    compileLog,
    processes: { before, after },
  });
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
console.log(`[s2-05-rounds] 全部 ${ROUNDS} 轮通过`);
