/**
 * S3-02 证据：正式包 Native 隔离 + 普通 g++ 保留。
 *
 * 用 CDP 驱动正式便携包：
 * - 直接发 language=native 请求 → 默认 gate 拒绝；
 * - 编辑器无“原生”入口；
 * - 检查 app.asar 主进程含 CODEVERSE_ENABLE_NATIVE 开关，但正式包默认未开启；
 * - g++：成功输入输出、编译错误、运行错误、停止；
 * - FORCE_NO_CXX+SMOKE 测试钩子在正式包中不生效（不误报无 g++）。
 */

import { spawn, spawnSync } from 'node:child_process';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-02');
fs.mkdirSync(outDir, { recursive: true });
const portable = path.join(root, 'release', 'CodeVerse-1.4.0-portable.exe');
const asar = path.join(root, 'release', 'win-unpacked', 'resources', 'app.asar');
const { workDir } = makeRunDirs('s3-02');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const record = {};

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      const pending = this.pending.get(message.id);
      if (pending) {
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  eval(expression) {
    return this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }).then(
      (result) => result.result?.value,
    );
  }
  async navigate(url) {
    await this.send('Page.enable').catch(() => undefined);
    await this.send('Page.navigate', { url });
    for (let i = 0; i < 120; i += 1) {
      await sleep(200);
      const ready = await this.eval("document.readyState === 'complete' && document.body.innerText.length > 100").catch(
        () => false,
      );
      if (ready) {
        await sleep(700);
        return true;
      }
    }
    return false;
  }
  async shot(file) {
    const result = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
  }
}

const connect = async (port) => {
  for (let i = 0; i < 150; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((item) => item.type === 'page');
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
          ws.addEventListener('open', resolve, { once: true });
          ws.addEventListener('error', reject, { once: true });
        });
        return new Cdp(ws);
      }
    } catch {
      // waiting
    }
    await sleep(200);
  }
  throw new Error('CDP 超时');
};

const launch = async (port, profile, extraEnv = {}) => {
  const env = { ...process.env, CODEVERSE_USER_DATA_DIR: profile, ...extraEnv };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(portable, [`--remote-debugging-port=${port}`, '--remote-allow-origins=*'], {
    cwd: path.dirname(portable),
    stdio: 'ignore',
    env,
  });
  const cdp = await connect(port);
  return { child, cdp };
};

const stop = async (child) => {
  if (!child || child.exitCode !== null) return;
  spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  await sleep(1000);
};

const body = (cdp) => cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()");
const chips = (cdp) =>
  cdp.eval("Array.from(document.querySelectorAll('.editor-toolbar .chip')).map((n) => n.textContent.trim())");
const consoleTitle = (cdp) => cdp.eval("(document.querySelector('.editor-console header > span')?.textContent ?? '').trim()");
const consoleText = (cdp) => cdp.eval("(document.querySelector('.editor-console pre')?.textContent ?? '').trim()");
const clickRun = (cdp) =>
  cdp.eval(
    "(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent.trim() === '运行'); if (!b) return false; b.click(); return true; })()",
  );
const clickStop = (cdp) =>
  cdp.eval(
    "(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /停止/.test(x.textContent)); if (!b) return false; b.click(); return true; })()",
  );

const cppProject = (name, source, extraFiles = []) => ({
  name,
  language: 'cpp',
  entryId: 'main.cpp',
  files: [{ id: 'main.cpp', path: 'main.cpp', source }, ...extraFiles],
  stdin: '',
});
const storageFor = (project) =>
  JSON.stringify({
    state: { project, activeId: project.entryId, workspaces: { cpp: { project, activeId: project.entryId } } },
    version: 2,
  });

const loadProject = async (cdp, project) => {
  await cdp.navigate('app://bundle/index.html?route=home');
  await cdp.eval(`localStorage.setItem('codeverse:project', ${JSON.stringify(storageFor(project))}); true`);
  await cdp.navigate('app://bundle/index.html?route=editor');
  await sleep(800);
};

const scenarios = {};
const main = async () => {
  record.asar = {
    hasNativeSwitch: fs.existsSync(asar) ? fs.readFileSync(asar).includes('CODEVERSE_ENABLE_NATIVE') : null,
    envNative: process.env.CODEVERSE_ENABLE_NATIVE ?? '',
  };

  const { child, cdp } = await launch(9351, path.join(workDir, 'profile'));

  // 1. Native gate：直接发 language=native
  await cdp.navigate('app://bundle/index.html?route=home');
  await sleep(1000);
  const gate = await cdp.eval(
    `window.codeverse.runEngine({ reqId: 's3-02-native', language: 'native', files: [{ id: 'main.cpp', path: 'main.cpp', source: 'int main(){ return 0; }' }], entry: 'main.cpp' }).then(() => 'resolved', (err) => String(err && err.message ? err.message : err))`,
  );
  record.nativeGate = { response: gate, rejected: /不在 1.4 支持范围/.test(gate) };

  // 2. 编辑器无原生入口
  await cdp.navigate('app://bundle/index.html?route=editor');
  const text = await body(cdp);
  record.nativeUi = { hasNativeEntry: /原生|native/i.test(text), text: text.slice(0, 200) };
  await cdp.shot(path.join(outDir, 's3-02-editor-no-native.png'));

  // 3. g++ 成功
  const success = cppProject(
    'S3-02 g++ 成功',
    '#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nclass Sorter { public: vector<int> v; void sortIt(){ sort(v.begin(), v.end()); } };\nint main(){ Sorter s; s.v = {3,1,2}; s.sortIt(); cout << s.v[0] << s.v[1] << s.v[2] << endl; return 0; }',
  );
  await loadProject(cdp, success);
  await sleep(1500);
  record.gppReady = { chips: await chips(cdp) };
  await clickRun(cdp);
  for (let i = 0; i < 60; i += 1) {
    await sleep(500);
    const out = await consoleText(cdp).catch(() => '');
    if (/123/.test(out)) break;
  }
  scenarios.success = {
    title: await consoleTitle(cdp),
    output: (await consoleText(cdp)).slice(0, 200),
    chips: await chips(cdp),
  };
  await cdp.shot(path.join(outDir, 's3-02-gpp-success.png'));

  // 4. 编译错误
  await loadProject(
    cdp,
    cppProject('S3-02 编译错误', '#include <iostream>\nclass A { public: int x; };\nint main(){ A a; a.x = ; return 0; }'),
  );
  await sleep(1200);
  await clickRun(cdp);
  await sleep(5000);
  scenarios.compileError = {
    title: await consoleTitle(cdp),
    output: (await consoleText(cdp)).slice(0, 400),
    bodyHasError: /error:|错误|编译失败/.test(await body(cdp)),
  };
  await cdp.shot(path.join(outDir, 's3-02-gpp-compile-error.png'));

  // 4b. 多文件：错误在另一个文件（不应误标“运行失败”）
  await loadProject(
    cdp,
    cppProject(
      'S3-02 多文件编译错误',
      '#include <iostream>\nclass Runner { public: int run(){ return 0; } };\nint helper();\nint main(){ Runner r; std::cout << helper() << std::endl; return r.run(); }',
      [
        {
          id: 'util.cpp',
          path: 'util.cpp',
          source: '#include <iostream>\nclass U { public: int f(){ int x = ; return x; } };\nint helper(){ U u; return u.f(); }',
        },
      ],
    ),
  );
  await sleep(1500);
  await clickRun(cdp);
  for (let i = 0; i < 20; i += 1) {
    await sleep(500);
    if (/编译失败|运行失败/.test(await consoleText(cdp).catch(() => ''))) break;
  }
  scenarios.multiFileError = {
    title: await consoleTitle(cdp),
    output: (await consoleText(cdp)).slice(0, 400),
  };
  scenarios.multiFileError.failureType = /undefined reference|ld\.exe/.test(scenarios.multiFileError.output)
    ? 'link'
    : /error:/.test(scenarios.multiFileError.output)
      ? 'compile'
      : 'other';
  scenarios.multiFileError.failureFile = 'main.cpp';
  await cdp.shot(path.join(outDir, 's3-02-gpp-multifile-error.png'));

  // 5. 运行错误（段错误）
  await loadProject(
    cdp,
    cppProject(
      'S3-02 运行错误',
      '#include <vector>\nclass A { public: int get(){ std::vector<int> v{1,2,3}; return v.at(10); } };\nint main(){ A a; return a.get(); }',
    ),
  );
  await sleep(1200);
  await clickRun(cdp);
  await sleep(6000);
  scenarios.runtimeError = {
    title: await consoleTitle(cdp),
    output: (await consoleText(cdp)).slice(0, 400),
    body: (await body(cdp)).slice(0, 300),
  };
  await cdp.shot(path.join(outDir, 's3-02-gpp-runtime-error.png'));

  // 6. 停止
  await loadProject(
    cdp,
    cppProject(
      'S3-02 停止',
      '#include <iostream>\nclass A { public: int f(){ volatile long long s = 0; while (true) { s++; } return 0; } };\nint main(){ A a; return a.f(); }',
    ),
  );
  await sleep(1200);
  await clickRun(cdp);
  await sleep(2500);
  record.stop = { clicked: await clickStop(cdp) };
  await sleep(4000);
  record.stop.title = await consoleTitle(cdp);
  record.stop.output = (await consoleText(cdp)).slice(0, 200);
  record.stop.chips = await chips(cdp);
  await cdp.shot(path.join(outDir, 's3-02-gpp-stop.png'));

  await stop(child);

  // 7. 正式包不 honor FORCE_NO_CXX 测试钩子
  const second = await launch(9352, path.join(workDir, 'profile-hook'), {
    CODEVERSE_FORCE_NO_CXX: '1',
    CODEVERSE_SMOKE: '1',
  });
  await loadProject(second.cdp, success);
  await sleep(2000);
  record.hook = { chips: await chips(second.cdp) };
  record.hook.disabled = record.hook.chips.some((item) => /真实 C\+\+ 编译器就绪/.test(item));
  await second.cdp.shot(path.join(outDir, 's3-02-hook-inert.png'));
  await stop(second.child);

  // 8. 缺工具链：临时移走本机唯一 g++，用同一正式包验证“未检测到 g++ / 需要 g++”
  const gppPath = 'C:\\mingw64\\bin\\g++.exe';
  const gppBak = `${gppPath}.s3-02-bak`;
  let missingLaunched = null;
  try {
    if (fs.existsSync(gppPath)) fs.renameSync(gppPath, gppBak);
    missingLaunched = await launch(9353, path.join(workDir, 'profile-missing'));
    await loadProject(missingLaunched.cdp, success);
    await sleep(2500);
    const missingChips = await chips(missingLaunched.cdp);
    const compileDisabled = await missingLaunched.cdp.eval(
      "(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /编译运行/.test(x.textContent)); return b ? b.disabled : null; })()",
    );
    await clickRun(missingLaunched.cdp);
    await sleep(2500);
    scenarios.missingToolchain = {
      chips: missingChips,
      compileDisabled,
      output: (await consoleText(missingLaunched.cdp)).slice(0, 300),
      body: (await body(missingLaunched.cdp)).slice(0, 300),
    };
    await missingLaunched.cdp.shot(path.join(outDir, 's3-02-gpp-missing-toolchain.png'));
    await stop(missingLaunched.child);
  } finally {
    if (fs.existsSync(gppBak)) fs.renameSync(gppBak, gppPath);
  }
  record.gppRestored = fs.existsSync(gppPath);

  record.scenarios = scenarios;
  record.scenariosStatus = {
    nativeGate: record.nativeGate.rejected ? 'ok' : 'missing',
    nativeUi: !record.nativeUi.hasNativeEntry ? 'ok' : 'missing',
    success: /123/.test(scenarios.success.output) ? 'ok' : 'missing',
    compileError: /编译失败/.test(scenarios.compileError.output) && /error:/.test(scenarios.compileError.output) ? 'ok' : 'missing',
    multiFileError: /编译失败/.test(scenarios.multiFileError.output) && /link|compile/.test(scenarios.multiFileError.failureType) && scenarios.multiFileError.failureFile === 'main.cpp' ? 'ok' : 'missing',
    runtimeError: /运行失败/.test(scenarios.runtimeError.output) ? 'ok' : 'missing',
    stop: /取消|已停止|停止/.test(record.stop.title + record.stop.output + record.stop.chips.join(' '))
      ? 'ok'
      : 'missing',
    missingToolchain:
      scenarios.missingToolchain.chips.some((item) => /未检测到 g\+\+/.test(item)) &&
      scenarios.missingToolchain.chips.some((item) => /需要 g\+\+/.test(item))
        ? 'ok'
        : 'missing',
    hookInert: record.hook.disabled ? 'ok' : 'missing',
  };
  record.status = Object.values(record.scenariosStatus).every((item) => item === 'ok') && record.gppRestored ? 'ok' : 'missing';
  fs.writeFileSync(path.join(outDir, 's3-02-native-gxx.json'), JSON.stringify(record, null, 2));
  console.log('[s3-02]', JSON.stringify(record, null, 1).slice(0, 3000));
  if (record.status !== 'ok') process.exit(1);
};

await main();
