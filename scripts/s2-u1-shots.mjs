/**
 * U1 证据：模拟“本机没有 g++”（CODEVERSE_FORCE_NO_CXX=1，仅 smoke/test 门禁），
 * 补「需要 g++」徽章与运行拦截提示的 UI 截图。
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
const { workDir, profileDir } = makeRunDirs('u1');

const realProgram = `#include <iostream>
using namespace std;
class Adder {
public:
  int a;
  int b;
  int sum() { return a + b; }
};
int main(){
  Adder x;
  x.a = 1;
  x.b = 2;
  cout << x.sum() << endl;
  return 0;
}`;

const project = {
  name: 'U1 缺 g++ 界面',
  language: 'cpp',
  entryId: 'main.cpp',
  files: [{ id: 'main.cpp', path: 'main.cpp', source: realProgram }],
  stdin: '1 2\n',
};

const RENDERER_SCRIPT = () => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const record = { case: 'U1 缺 g++', operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 25000, interval = 150) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};
const chips = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
const run = async () => {
  await waitFor(() => qa('.editor-toolbar .chip').length > 0, 20000);
  await wait(600);
  record.chipsEarly = chips();
  // 语法检查是异步的：等它落定再记录稳定徽章（class 程序首次检查可能出现短暂“语法问题”）
  await waitFor(() => !chips().some((item) => item.includes('语法问题')), 3000);
  await wait(300);
  record.chips = chips();
  const compile = qa('button').find((item) => item.textContent.trim() === '编译运行');
  record.compileButtonDisabled = compile ? compile.disabled : null;
  log('初始徽章', { chips: record.chips, chipsEarly: record.chipsEarly, compileButtonDisabled: record.compileButtonDisabled });
  const runButton = qa('button').find((item) => item.textContent.trim() === '运行');
  if (runButton) runButton.click();
  await wait(900);
  record.afterRun = {
    chips: chips(),
    error: q('.editor-console__errorline')?.textContent?.trim() ?? '',
    console: q('.editor-console pre')?.textContent?.trim() ?? '',
  };
  log('点击运行后', record.afterRun);
  record.status =
    record.chips.includes('未检测到 g++') &&
    record.chips.some((item) => item.includes('需要 g++')) &&
    record.compileButtonDisabled === true &&
    /g\\+\\+/.test(record.afterRun.error) &&
    !record.afterRun.console.includes('正在调用 g++') &&
    !record.afterRun.chips.includes('语法检查通过')
      ? 'ok'
      : 'missing';
  return record;
};
return run();
`;

const out = path.join(outDir, 's2-u1-no-gxx.png');
const recordPath = out.replace(/\.png$/i, '.json');
fs.rmSync(out, { force: true });
fs.rmSync(recordPath, { force: true });
const payloadPath = path.join(workDir, 'u1.storage.json');
const storage = {
  'codeverse:project': JSON.stringify({
    state: { project, activeId: 'main.cpp', workspaces: { cpp: { project, activeId: 'main.cpp' } } },
    version: 2,
  }),
  'codeverse:guide-seen': '1',
  'codeverse:editor-guide-v1': 'done',
};
fs.writeFileSync(payloadPath, JSON.stringify({ storage, query: 'route=editor' }, null, 2));
const scriptPath = path.join(workDir, 'u1.script.js');
fs.writeFileSync(scriptPath, RENDERER_SCRIPT());
const countCpp = () => {
  const result = spawnSync('tasklist', ['/FI', 'IMAGENAME eq g++.exe', '/NH'], { encoding: 'utf8', windowsHide: true });
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  return /No tasks|没有运行的任务/i.test(text) ? 0 : (text.match(/g\+\+\.exe/gi) ?? []).length;
};
const cppBefore = countCpp();
const env = { ...process.env, NODE_ENV: 'production', CODEVERSE_SMOKE: '1', CODEVERSE_FORCE_NO_CXX: '1' };
delete env.ELECTRON_RUN_AS_NODE;
console.log('[u1] 运行（强制无 g++）');
const result = spawnSync(
  electronBinary,
  [
    '.',
    '--smoke',
    `--smoke-out=${out}`,
    '--smoke-wait=2400',
    `--user-data-dir=${profileDir}`,
    '--smoke-query=route=editor',
    `--smoke-project=${payloadPath}`,
    `--smoke-script=${scriptPath}`,
  ],
  { cwd: root, stdio: 'inherit', env, timeout: 180000 },
);
if (result.status !== 0 || !fs.existsSync(out)) {
  console.error(`[u1] 失败: exit=${result.status}`);
  process.exit(1);
}
const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
await new Promise((resolve) => setTimeout(resolve, 800));
if (record) {
  const cppAfter = countCpp();
  record.processes = { before: cppBefore, after: cppAfter };
  fs.writeFileSync(recordPath, JSON.stringify(record, null, 2));
  if (cppAfter > 0) record.status = 'missing';
}
if (!record || record.status !== 'ok') {
  console.error(`[u1] 未达到预期: ${JSON.stringify(record?.afterRun ?? null)}`);
  process.exit(1);
}
console.log('[u1] 通过：', JSON.stringify(record.chips));
