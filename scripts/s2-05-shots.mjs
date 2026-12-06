/**
 * S2-05 取消与重复运行：第一增量证据。
 *
 * 覆盖：
 * - 编译运行中取消：g++/被测程序子进程要被真正结束（不是等 8s 超时），
 *   UI 回到可运行状态并显示取消结果；退出后再用 tasklist 核对没有残留 program.exe。
 * - 动画运行中取消后立即重跑：迟到结果不覆盖新结果，最终轨迹正常。
 *
 * 运行：pnpm build && node scripts/s2-05-shots.mjs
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
const { workDir, profileDir } = makeRunDirs('s2-05');

/** 永远跑不完的程序：只能靠取消或 8s 超时结束。 */
/** 先输出一行再死循环：给脚本一个“程序已经跑起来”的时间窗，便于验证任务真的被终止。 */
const loopProgram = `#include <stdio.h>
int main(){
  printf("started\\n");
  fflush(stdout);
  int i = 0;
  while (1) { i = i + 1; }
  return 0;
}`;

/** 慢动画程序：300 万次写入；配合证据脚本调大的执行预算，单次运行可持续数秒。 */
const slowProgram = `int a[100];
int main(){
  for (int i = 0; i < 3000000; i++) { a[i % 100] = i; }
  return 0;
}`;

/** 编译必然失败的源码：用于“失败后再跑” */
const brokenProgram = `#include <iostream>
using namespace std;
class Broken { public: int v; };
int main(){
  int a = ;
  cout << a << endl;
}`;

/** 6000 个函数的大源码：g++ -O0 解析需要 1s 以上，便于在“编译阶段”点取消。 */
const bigSource = [
  ...Array.from({ length: 6000 }, (_, index) => `int f${index}(int x){ return x + ${index}; }`),
  'int main(){ int s = 0;',
  ...Array.from({ length: 60 }, (_, index) => `  s += f${index * 100}(1);`),
  '  return 0;',
  '}',
].join('\n');

const CASES = [
  {
    file: 's2-05-cancel-compile.png',
    label: 'S2-05 编译运行中取消（子进程终止）',
    query: 'route=editor&autorun=1',
    flow: 'cancelCompile',
    click: '编译运行',
    project: { name: 'S2-05 取消编译', source: loopProgram },
  },
  {
    file: 's2-05-double-run.png',
    label: 'S2-05 快速两次运行',
    query: 'route=editor&autorun=1',
    flow: 'doubleRun',
    project: { name: 'S2-05 取消重跑', source: 'int g[3][3];\nint main() { for (int i = 0; i < 3; i++) g[i][i] = 1; return 0; }' },
  },
  {
    file: 's2-05-cancel-gxx.png',
    label: 'S2-05 编译阶段取消（g++ 被杀）',
    query: 'route=editor&autorun=1',
    flow: 'cancelCompilePhase',
    click: '编译运行',
    project: { name: 'S2-05 取消 g++', source: bigSource },
  },
  {
    file: 's2-05-cancel-then-run.png',
    label: 'S2-05 取消后换工程并运行',
    query: 'route=editor&autorun=1',
    flow: 'cancelThenTemplate',
    project: { name: 'S2-05 取消换工程', source: loopProgram },
  },
  {
    file: 's2-05-fail-then-rerun.png',
    label: 'S2-05 编译失败后再运行',
    query: 'route=editor&autorun=1',
    flow: 'failThenRerun',
    project: { name: 'S2-05 失败后重跑', source: brokenProgram },
  },
  {
    file: 's2-05-cancel-compile-clean.png',
    label: 'S2-05 干净会话单独取消编译',
    query: 'route=editor',
    flow: 'cancelCompileClean',
    project: { name: 'S2-05 干净取消编译', source: loopProgram },
  },
  {
    file: 's2-05-cancel-then-compile.png',
    label: 'S2-05 取消编译后立即再编译（迟到结果不覆盖）',
    query: 'route=editor',
    flow: 'cancelThenCompile',
    project: { name: 'S2-05 取消再编译', source: bigSource },
  },
  {
    file: 's2-05-cancel-animation.png',
    label: 'S2-05 动画运行中取消后重跑',
    query: 'route=editor&autorun=1',
    flow: 'cancelAnimation',
    project: { name: 'S2-05 动画取消', source: slowProgram },
  },
];

const countProcess = (name) => {
  const result = spawnSync('tasklist', ['/FI', `IMAGENAME eq ${name}`, '/NH'], { encoding: 'utf8', windowsHide: true });
  const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (/No tasks|没有运行的任务/i.test(text)) return 0;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (text.match(new RegExp(escaped, 'gi')) ?? []).length;
};
const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 20000, interval = 120) => {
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
const setSelect = (selector, value) => {
  const el = q(selector);
  if (!el) return false;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
};

const consoleText = () => [q('.editor-console pre')?.textContent ?? '', q('.editor-console__errorline')?.textContent ?? ''].join(' ').replace(/\\s+/g, ' ').trim();
const chips = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
const metaText = () => q('.editor-console__meta')?.textContent?.trim() ?? '';
const runCountChips = () => chips().filter((item) => /步轨迹|已录制/.test(item));

const run = async () => {
  await wait(900);

  if (config.flow === 'cancelCompilePhase') {
    if (!clickButton(new RegExp('^' + config.click + '$'))) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    const compiling = await waitFor(() => /正在调用 g\\+\\+/.test(consoleText()), 20000);
    record.startedCompiling = compiling;
    // 大源码编译需要 1s+：等 400ms 就点停止，取消落在 g++ 阶段
    await wait(400);
    const cancelAt = Date.now();
    const stopped = clickButton(/^停止$/);
    await waitFor(() => !/正在调用 g\\+\\+/.test(consoleText()), 15000);
    await wait(600);
    record.cancel = {
      stopped,
      elapsedMs: Date.now() - cancelAt,
      console: consoleText().slice(0, 200),
      chips: chips(),
    };
    log('编译阶段点停止', record.cancel);
    record.status =
      compiling && stopped && record.cancel.elapsedMs < 8000 && !/正在调用 g\\+\\+/.test(record.cancel.console)
        ? 'ok'
        : 'missing';
    return record;
  }
  if (config.flow === 'cancelCompileClean') {
    // 干净会话（无 autorun 动画残留）：单独编译→停止，必须拿到取消文案而不是卡在“正在调用 g++”
    if (!clickButton(/^编译运行$/)) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    const compiling = await waitFor(() => /正在调用 g\\+\\+/.test(consoleText()), 20000);
    await wait(600);
    const cancelAt = Date.now();
    const stopped = clickButton(/^停止$/);
    const cancelledText = await waitFor(() => /已取消/.test(consoleText()), 8000);
    await wait(400);
    record.cancel = {
      compiling,
      stopped,
      cancelledText,
      console: consoleText().slice(0, 160),
      meta: metaText(),
      hasStopButton: qa('button').some((item) => item.textContent.trim() === '停止'),
      elapsedMs: Date.now() - cancelAt,
    };
    log('干净会话取消编译', record.cancel);
    record.status =
      compiling &&
      stopped &&
      cancelledText &&
      record.cancel.console.includes('已取消') &&
      !record.cancel.console.includes('正在调用 g++') &&
      record.cancel.meta.includes('真实 g++') &&
      !record.cancel.hasStopButton
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'cancelThenCompile') {
    // 取消编译 A 后立刻发起编译 B：A 的迟到结果不能覆盖 B 的输出与归属
    if (!clickButton(/^编译运行$/)) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    const compiling = await waitFor(() => /正在调用 g\\+\\+/.test(consoleText()), 20000);
    await wait(300);
    const stopped = clickButton(/^停止$/);
    await wait(120);
    record.cancelled = { compiling, stopped, console: consoleText().slice(0, 120), meta: metaText() };
    log('取消 A', record.cancelled);
    const second = clickButton(/^编译运行$/);
    const done = await waitFor(() => /编译并运行成功|编译失败/.test(consoleText()) && /真实 g\\+\\+/.test(metaText()), 60000);
    await wait(300);
    record.b = { second, done, console: consoleText().slice(0, 160), meta: metaText(), hasError: Boolean(q('.editor-console__errorline')) };
    log('B 完成', record.b);
    // 给 A 的迟到结果 3s：它必须被 reqId 守卫丢弃
    await wait(3000);
    record.final = { console: consoleText().slice(0, 160), meta: metaText(), hasError: Boolean(q('.editor-console__errorline')) };
    log('等待 A 迟到结果后', record.final);
    record.status =
      compiling &&
      stopped &&
      second &&
      done &&
      record.b.meta === record.final.meta &&
      /编译并运行成功/.test(record.final.console) &&
      !/已取消/.test(record.final.console)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'cancelAnimation') {
    // 慢动画：先调大执行预算，让一次运行持续数秒，再在运行中点停止；
    // 取消生效应表现为 UI 及时回到可运行态 + 控制台出现“已取消执行”，而不是跑完后再重跑。
    window.__CODEVERSE_EVIDENCE__ = true;
    window.__CODEVERSE_EDITOR_LIMITS__ = { maxTraceSteps: 5000, maxTraceBytes: 16 * 1024 * 1024, maxExecSteps: 20000000, timeMs: 30000 };
    const started = clickButton(/^运行$/);
    const stopAppeared = await waitFor(
      () => qa('button').some((item) => item.textContent.trim() === '停止'),
      8000,
      40,
    );
    const cancelAt = Date.now();
    const stopped = stopAppeared && clickButton(/^停止$/);
    // 取消后：若执行真被打断，运行态会很快结束且控制台出现“已取消执行”
    const cancelledText = await waitFor(() => /已取消/.test(consoleText()), 8000, 80);
    const stoppedBack = await waitFor(() => !qa('button').some((item) => item.textContent.trim() === '停止'), 12000, 100);
    await wait(500);
    record.cancel = {
      started,
      stopAppeared,
      stopped,
      stoppedBack,
      cancelledText,
      elapsedMs: Date.now() - cancelAt,
      console: consoleText().slice(0, 200),
      chips: chips(),
      hasError: Boolean(q('.editor-console__errorline')),
    };
    log('动画运行中点停止', record.cancel);
    // 恢复默认预算后重跑，确认取消不会卡住后续运行
    window.__CODEVERSE_EDITOR_LIMITS__ = null;
    window.__CODEVERSE_EVIDENCE__ = false;
    const rerun = clickButton(/^运行$/);
    await waitFor(() => runCountChips().length > 0, 25000);
    await wait(1200);
    record.after = { rerun, chips: chips(), meta: metaText(), hasError: Boolean(q('.editor-console__errorline')) };
    log('取消后立刻重跑', record.after);
    const rerunOk = rerun && runCountChips().length > 0 && /步/.test(record.after.meta);
    if (stopped && cancelledText && stoppedBack && rerunOk) {
      record.status = 'ok';
    } else if (stopped && stoppedBack && rerunOk) {
      // 停止点了、UI 回到可运行、重跑正常，但没看到“已取消执行”：执行是否被中断仍未证明
      record.status = 'partial';
      record.note = '未捕获取消文案：首次运行可能在取消生效前已完成或取消未生效，不能据此证明执行被中断';
    } else {
      record.status = 'missing';
    }
    return record;
  }

  if (config.flow === 'cancelThenTemplate') {
    // 取消编译后立刻换模板工程再运行：旧任务不能污染新结果
    if (!clickButton(/^编译运行$/)) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    const compiling = await waitFor(() => /正在调用 g\\+\\+/.test(consoleText()), 20000);
    await wait(1200);
    const stopped = clickButton(/^停止$/);
    await waitFor(() => !/正在调用 g\\+\\+/.test(consoleText()), 15000);
    await wait(400);
    record.cancelled = { compiling, stopped, console: consoleText().slice(0, 120) };
    // 换到模板工程（cpp-sort）并运行
    setSelect('select[aria-label="载入示例模板"]', 'cpp-sort');
    await wait(1200);
    const ran = clickButton(/^运行$/);
    await waitFor(() => runCountChips().length > 0, 25000);
    await wait(1500);
    record.after = {
      ran,
      chips: chips(),
      meta: metaText(),
      console: consoleText().slice(0, 120),
      hasError: Boolean(q('.editor-console__errorline')),
    };
    log('取消后换工程并运行', record.after);
    record.status =
      compiling && stopped && ran && runCountChips().length > 0 && /步/.test(record.after.meta) && !record.after.hasError
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'failThenRerun') {
    // 先让真实编译失败，再换模板运行，确认失败不会一直卡住结果
    if (!clickButton(/^编译运行$/)) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    const failed = await waitFor(() => /编译失败/.test(consoleText()), 25000);
    await wait(600);
    record.failure = { failed, console: consoleText().slice(0, 160) };
    setSelect('select[aria-label="载入示例模板"]', 'cpp-sort');
    await wait(1200);
    const ran = clickButton(/^运行$/);
    await waitFor(() => runCountChips().length > 0, 25000);
    await wait(1500);
    record.after = {
      ran,
      chips: chips(),
      meta: metaText(),
      hasError: Boolean(q('.editor-console__errorline')),
    };
    log('失败后再运行', { failure: record.failure, after: record.after });
    record.status =
      failed && ran && runCountChips().length > 0 && /步/.test(record.after.meta) && !record.after.hasError
        ? 'ok'
        : 'missing';
    return record;
  }


  if (config.flow === 'cancelCompile') {
    if (!clickButton(new RegExp('^' + config.click + '$'))) {
      log('找不到编译运行按钮');
      record.status = 'missing';
      return record;
    }
    const compiling = await waitFor(() => /正在调用 g\\+\\+/.test(consoleText()), 20000);
    record.startedCompiling = compiling;
    // g++ 编译约 0.3-0.5s，等 1.5s 再取消，确保被测程序已经启动（才会走到 killTree 真切子进程）
    await wait(1500);
    log('已开始调用 g++ 并让程序跑起来', { console: consoleText().slice(0, 80) });
    const cancelAt = Date.now();
    const stopped = clickButton(/^停止$/);
    await waitFor(() => !/正在调用 g\\+\\+/.test(consoleText()), 10000);
    await wait(600);
    record.cancel = {
      stopped,
      elapsedMs: Date.now() - cancelAt,
      console: consoleText().slice(0, 200),
      chips: chips(),
    };
    log('点击停止后', record.cancel);
    // 取消后应当很快回到可运行态（若等 8s 超时说明子进程没被杀）
    record.status =
      compiling &&
      stopped &&
      record.cancel.elapsedMs < 4000 &&
      !/正在调用 g\\+\\+/.test(record.cancel.console)
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'doubleRun') {
    // 快速两次运行：第二次请求必须留下结果，迟到/旧结果不能覆盖
    // 连续两次运行：每次先等“运行”按钮出现再点，避免第一次还没结束就找不到按钮
    let clicks = 0;
    for (let attempt = 0; attempt < 8 && clicks < 2; attempt += 1) {
      if (clickButton(/^运行$/)) clicks += 1;
      await wait(300);
    }
    await waitFor(() => runCountChips().length > 0, 25000);
    await wait(1500);
    record.sequence = { clicks };
    record.after = {
      chips: chips(),
      meta: metaText(),
      console: consoleText().slice(0, 120),
      hasError: Boolean(q('.editor-console__errorline')),
      metas: qa('.editor-console__meta').length,
    };
    log('快速两次运行', record.after);
    record.status =
      clicks === 2 &&
      runCountChips().length > 0 &&
      /步/.test(record.after.meta) &&
      !record.after.hasError &&
      record.after.metas === 1
        ? 'ok'
        : 'missing';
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
const only = process.env.S2_05_ONLY;
for (const testCase of CASES.filter((item) => (only ? item.file.includes(only) : true))) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(payloadPath, JSON.stringify(storagePayload(testCase), null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, { flow: testCase.flow, click: testCase.click ?? null }));
  const programBefore = countProcess('program.exe');
  const cppBefore = countProcess('g++.exe');
  console.log(`[s2-05] ${testCase.file}（运行前 program.exe=${programBefore}, g++.exe=${cppBefore}）`);
  const env = { ...process.env, NODE_ENV: 'production', CODEVERSE_COMPILE_TMP: workDir };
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
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env, timeout: 240000 },
  );
  const mainOut = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  process.stdout.write(mainOut);
  const compileLog = mainOut.split(/\r?\n/).filter((line) => line.includes('[compile]'));
  const engineHostLog = mainOut.split(/\r?\n/).filter((line) => line.includes('[engine-host]'));
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const programAfter = countProcess('program.exe');
  const cppAfter = countProcess('g++.exe');
  console.log(`[s2-05] ${testCase.file} 退出后 program.exe=${programAfter}, g++.exe=${cppAfter}`);
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s2-05] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (record) {
    record.processes = { before: { program: programBefore, cpp: cppBefore }, after: { program: programAfter, cpp: cppAfter } };
    record.compileLog = compileLog;
    record.engineHostLog = engineHostLog;
    if (testCase.flow === 'cancelAnimation' && !engineHostLog.some((line) => /cancelled=true/.test(line))) {
      record.status = 'partial';
      record.note = '未从 engine-host 日志确认 worker 被终止（cancelled=true）';
    }
    const killedOk = compileLog.some((line) => /taskkill pid=\d+ status=0/.test(line));
    if ((testCase.flow === 'cancelCompile' || testCase.flow === 'cancelCompilePhase') && !killedOk) record.status = 'missing';
    if (testCase.flow === 'cancelCompile' && programAfter > 0) record.status = 'missing';
  }
  if (record?.status === 'partial') {
    console.log(`[s2-05] 部分通过（如实记录）: ${testCase.file} — ${record.note ?? '未捕获取消文案'}`);
  } else if (!record || record.status !== 'ok') {
    console.error(`[s2-05] 未达到预期: ${testCase.file} (${JSON.stringify(record?.cancel ?? record?.after ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-05-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      profile: profileDir,
      compileTemp: workDir,
      processes: item.record.processes ?? null,
      compileLog: item.record.compileLog ?? null,
      engineHostLog: item.record.engineHostLog ?? null,
      startedCompiling: item.record.startedCompiling ?? null,
      cancel: item.record.cancel ?? null,
      sequence: item.record.sequence ?? null,
      after: item.record.after ?? null,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-05] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-05] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-05] 全部 ${results.length} 张完成 → docs/`);
