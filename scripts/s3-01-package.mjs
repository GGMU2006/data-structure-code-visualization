/**
 * S3-01 目标包身份证据（正式包，无内置 smoke 入口）。
 *
 * 用 Chrome DevTools Protocol 驱动安装后的正式产物：版本页、v1 旧数据迁移、重启恢复、
 * 默认安装路径/快捷方式、静默卸载残留；并验证正式包设置 CODEVERSE_SMOKE* 也不会执行脚本。
 */

import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-package');
const { workDir, profileDir } = makeRunDirs('s3-01');
const releaseDir = path.join(root, 'release');
const setup = path.join(releaseDir, 'CodeVerse-Setup-1.4.0.exe');
const portable = path.join(releaseDir, 'CodeVerse-1.4.0-portable.exe');
const customInstall = path.join(workDir, 'custom-install');
const setupName = 'CodeVerse-Setup-1.4.0.exe';
const exeName = '星码 CodeVerse.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** NSIS /S 安装会解压到 %TEMP%\ns*.tmp，正常应自清理；异常退出时回收，避免 C: 盘累积。 */
const cleanupNsisTemp = () => {
  try {
    for (const name of fs.readdirSync(process.env.TEMP ?? '')) {
      if (/^(ns[a-z0-9]+\.tmp|~nsu\.tmp)$/i.test(name)) {
        fs.rmSync(path.join(process.env.TEMP ?? '', name), { recursive: true, force: true });
      }
    }
  } catch {
    // 清理失败不影响证据
  }
};
cleanupNsisTemp();
fs.mkdirSync(outDir, { recursive: true });

const sha256 = (file) => {
  const result = spawnSync('certutil', ['-hashfile', file, 'SHA256'], { encoding: 'utf8', windowsHide: true });
  const match = (result.stdout ?? '').match(/[0-9a-f]{64}/i);
  return match ? match[0].toLowerCase() : '';
};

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
    for (let i = 0; i < 100; i += 1) {
      await sleep(200);
      const ready = await this.eval("document.readyState === 'complete' && document.body.innerText.length > 100").catch(
        () => false,
      );
      if (ready) {
        await sleep(600);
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
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await response.json();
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
      // 端口还没起来
    }
    await sleep(200);
  }
  throw new Error(`CDP 连接超时: ${port}`);
};

const launch = async (exe, port, profile, extraEnv = {}) => {
  const env = { ...process.env, CODEVERSE_USER_DATA_DIR: profile, ...extraEnv };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.CODEVERSE_SMOKE;
  delete env.CODEVERSE_SMOKE_OUT;
  delete env.CODEVERSE_SMOKE_SCRIPT;
  delete env.CODEVERSE_SMOKE_PROJECT;
  const child = spawn(exe, [`--remote-debugging-port=${port}`, '--remote-allow-origins=*'], {
    cwd: path.dirname(exe),
    stdio: 'ignore',
    env,
    windowsHide: false,
  });
  const cdp = await connect(port);
  return { child, cdp };
};

const stop = async (child, cdp) => {
  if (!child || child.exitCode !== null) return;
  await sleep(1200);
  cdp?.send('Browser.close').catch(() => undefined);
  await sleep(800);
  if (child.exitCode === null) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  await sleep(600);
};

const waitFor = async (fn, timeout = 30000, interval = 250) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const value = await fn();
    if (value) return value;
    await sleep(interval);
  }
  return null;
};

const appUrl = (query) => `app://bundle/index.html${query ? `?${query}` : ''}`;
const readChips = (cdp) =>
  cdp.eval("Array.from(document.querySelectorAll('.editor-toolbar .chip')).map((n) => n.textContent.trim())");
const readStored = (cdp) =>
  cdp.eval(
    "(() => { try { return JSON.parse(localStorage.getItem('codeverse:project') || 'null'); } catch { return null; } })()",
  );
const bodyText = (cdp) => cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()");

const legacyProject = {
  name: '旧工程 2025',
  language: 'c',
  entryId: 'main.c',
  files: [{ id: 'main.c', path: 'main.c', source: '#include <stdio.h>\nint main(){ printf("legacy"); return 0; }' }],
  stdin: '7 8',
};

const info = {
  commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim(),
  dirty: Boolean(
    spawnSync('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root, encoding: 'utf8' }).stdout.trim(),
  ),
  node: process.version,
  electron: require('electron/package.json').version,
  builder: require('electron-builder/package.json').version,
  os: spawnSync('cmd', ['/c', 'ver'], { encoding: 'utf8' }).stdout.trim(),
  arch: process.arch,
  appVersion: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
  setup: { file: setup, sha256: sha256(setup), bytes: fs.statSync(setup).size },
  portable: { file: portable, sha256: sha256(portable), bytes: fs.statSync(portable).size },
};
console.log('[s3-01] 产物身份', JSON.stringify(info, null, 2));

const checks = {};

// 1. 自定义目录安装
fs.rmSync(customInstall, { recursive: true, force: true });
checks.installExit = spawnSync(setup, ['/S', `/D=${customInstall}`], { windowsHide: true, timeout: 180000 }).status;
await waitFor(() => fs.existsSync(path.join(customInstall, exeName)), 30000, 1000);
const installedExe = path.join(customInstall, exeName);
checks.installed = fs.existsSync(installedExe);

if (!checks.installed) {
  fs.writeFileSync(path.join(outDir, 'install.json'), JSON.stringify({ info, checks }, null, 2));
  console.error('[s3-01] 安装失败');
  process.exit(1);
}

// 2. 安装版：版本页
{
  const { child, cdp } = await launch(installedExe, 9331, profileDir);
  await cdp.navigate(appUrl('route=settings'));
  const text = await bodyText(cdp);
  checks.version = { hasVersion: /1\.4\.0/.test(text), value: '1.4.0', text: text.slice(0, 300) };
  await cdp.shot(path.join(outDir, 's3-01-installed-version.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-installed-version.json'), JSON.stringify({ checks: checks.version }, null, 2));
  await stop(child, cdp);
}

// 3. 安装版：v1 旧数据迁移
{
  const { child, cdp } = await launch(installedExe, 9332, profileDir);
  await cdp.navigate(appUrl('route=home'));
  await cdp.eval(
    `localStorage.setItem('codeverse:project', ${JSON.stringify(
      JSON.stringify({ state: { project: legacyProject, activeId: 'main.c' }, version: 1 }),
    )}); true`,
  );
  await cdp.navigate(appUrl('route=editor&autorun=1'));
  const chips = (await waitFor(async () => {
    const value = await readChips(cdp).catch(() => []);
    return value.some((item) => /步/.test(item)) ? value : null;
  })) ?? [];
  const before = await readStored(cdp);
  await cdp.eval(
    "(() => { const button = Array.from(document.querySelectorAll('button')).find((item) => item.getAttribute('title') === '新建文件'); if (button) button.click(); return true; })()",
  );
  await sleep(700);
  const after = await readStored(cdp);
  checks.legacy = {
    chips,
    filePane: await cdp.eval("(document.querySelector('.editor-filepane')?.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 100)"),
    versionBefore: before?.version ?? null,
    nameAfter: after?.state?.project?.name ?? '',
    filesAfter: Array.isArray(after?.state?.project?.files) ? after.state.project.files.length : 0,
    workspaces: Boolean(after?.state?.workspaces?.c),
    stdin: after?.state?.project?.stdin ?? '',
  };
  await cdp.shot(path.join(outDir, 's3-01-installed-legacy.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-installed-legacy.json'), JSON.stringify({ checks: checks.legacy }, null, 2));
  await stop(child, cdp);
}

// 4. 安装版：重启恢复
{
  const { child, cdp } = await launch(installedExe, 9333, profileDir);
  await cdp.navigate(appUrl('route=editor'));
  const stored = await readStored(cdp);
  checks.restart = {
    name: stored?.state?.project?.name ?? '',
    files: Array.isArray(stored?.state?.project?.files) ? stored.state.project.files.length : 0,
    stdin: stored?.state?.project?.stdin ?? '',
  };
  await cdp.shot(path.join(outDir, 's3-01-installed-restart.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-installed-restart.json'), JSON.stringify({ checks: checks.restart }, null, 2));
  await stop(child, cdp);
}

// 5. 便携包启动
{
  const { child, cdp } = await launch(portable, 9334, path.join(workDir, 'profile-portable'));
  await cdp.navigate(appUrl('route=home'));
  const text = await bodyText(cdp);
  checks.portable = { hasVersion: /1\.4\.0/.test(text), hasHome: /把代码/.test(text) };
  await cdp.shot(path.join(outDir, 's3-01-portable-home.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-portable-home.json'), JSON.stringify({ checks: checks.portable }, null, 2));
  await stop(child, cdp);
}

// 6. 正式包不执行 smoke 脚本（编译期门禁）
{
  const marker = path.join(workDir, 'smoke-marker.txt');
  const evilScript = path.join(workDir, 'evil.js');
  fs.writeFileSync(evilScript, 'return { evil: true };');
  const payload = path.join(workDir, 'evil-payload.json');
  fs.writeFileSync(payload, JSON.stringify({ storage: {}, query: 'route=home' }));
  const env = {
    ...process.env,
    CODEVERSE_USER_DATA_DIR: path.join(workDir, 'profile-evil'),
    CODEVERSE_SMOKE: '1',
    CODEVERSE_SMOKE_OUT: path.join(workDir, 'evil.png'),
    CODEVERSE_SMOKE_SCRIPT: evilScript,
    CODEVERSE_SMOKE_PROJECT: payload,
    CODEVERSE_SMOKE_QUERY: 'route=home',
  };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(portable, [], { cwd: path.dirname(portable), stdio: 'ignore', env });
  await sleep(5000);
  const alive = child.exitCode === null;
  const markerExists = fs.existsSync(marker);
  const shotExists = fs.existsSync(path.join(workDir, 'evil.png'));
  checks.smokeGate = { alive, markerExists, shotExists };
  await stop(child);
}


// 2. 安装版：版本页
{
  const { child, cdp } = await launch(installedExe, 9331, profileDir);
  await cdp.navigate(appUrl('route=settings'));
  const text = await bodyText(cdp);
  checks.version = { hasVersion: /1\.4\.0/.test(text), value: '1.4.0', text: text.slice(0, 300) };
  await cdp.shot(path.join(outDir, 's3-01-installed-version.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-installed-version.json'), JSON.stringify({ checks: checks.version }, null, 2));
  await stop(child, cdp);
}

// 3. 安装版：v1 旧数据迁移
{
  const { child, cdp } = await launch(installedExe, 9332, profileDir);
  await cdp.navigate(appUrl('route=home'));
  await cdp.eval(
    `localStorage.setItem('codeverse:project', ${JSON.stringify(
      JSON.stringify({ state: { project: legacyProject, activeId: 'main.c' }, version: 1 }),
    )}); true`,
  );
  await cdp.navigate(appUrl('route=editor&autorun=1'));
  const chips = (await waitFor(async () => {
    const value = await readChips(cdp).catch(() => []);
    return value.some((item) => /步/.test(item)) ? value : null;
  })) ?? [];
  const before = await readStored(cdp);
  await cdp.eval(
    "(() => { const button = Array.from(document.querySelectorAll('button')).find((item) => item.getAttribute('title') === '新建文件'); if (button) button.click(); return true; })()",
  );
  await sleep(700);
  const after = await readStored(cdp);
  checks.legacy = {
    chips,
    filePane: await cdp.eval("(document.querySelector('.editor-filepane')?.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 100)"),
    versionBefore: before?.version ?? null,
    nameAfter: after?.state?.project?.name ?? '',
    filesAfter: Array.isArray(after?.state?.project?.files) ? after.state.project.files.length : 0,
    workspaces: Boolean(after?.state?.workspaces?.c),
    stdin: after?.state?.project?.stdin ?? '',
  };
  await cdp.shot(path.join(outDir, 's3-01-installed-legacy.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-installed-legacy.json'), JSON.stringify({ checks: checks.legacy }, null, 2));
  await stop(child, cdp);
}

// 4. 安装版：重启恢复
{
  const { child, cdp } = await launch(installedExe, 9333, profileDir);
  await cdp.navigate(appUrl('route=editor'));
  const stored = await readStored(cdp);
  checks.restart = {
    name: stored?.state?.project?.name ?? '',
    files: Array.isArray(stored?.state?.project?.files) ? stored.state.project.files.length : 0,
    stdin: stored?.state?.project?.stdin ?? '',
  };
  await cdp.shot(path.join(outDir, 's3-01-installed-restart.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-installed-restart.json'), JSON.stringify({ checks: checks.restart }, null, 2));
  await stop(child, cdp);
}

// 5. 便携包启动
{
  const { child, cdp } = await launch(portable, 9334, path.join(workDir, 'profile-portable'));
  await cdp.navigate(appUrl('route=home'));
  const text = await bodyText(cdp);
  checks.portable = { hasVersion: /1\.4\.0/.test(text), hasHome: /把代码/.test(text) };
  await cdp.shot(path.join(outDir, 's3-01-portable-home.png'));
  fs.writeFileSync(path.join(outDir, 's3-01-portable-home.json'), JSON.stringify({ checks: checks.portable }, null, 2));
  await stop(child, cdp);
}

// 6. 正式包不执行 smoke 脚本（编译期门禁）
{
  const marker = path.join(workDir, 'smoke-marker.txt');
  const evilScript = path.join(workDir, 'evil.js');
  fs.writeFileSync(evilScript, 'return { evil: true };');
  const payload = path.join(workDir, 'evil-payload.json');
  fs.writeFileSync(payload, JSON.stringify({ storage: {}, query: 'route=home' }));
  const env = {
    ...process.env,
    CODEVERSE_USER_DATA_DIR: path.join(workDir, 'profile-evil'),
    CODEVERSE_SMOKE: '1',
    CODEVERSE_SMOKE_OUT: path.join(workDir, 'evil.png'),
    CODEVERSE_SMOKE_SCRIPT: evilScript,
    CODEVERSE_SMOKE_PROJECT: payload,
    CODEVERSE_SMOKE_QUERY: 'route=home',
  };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(portable, [], { cwd: path.dirname(portable), stdio: 'ignore', env });
  await sleep(5000);
  const alive = child.exitCode === null;
  const markerExists = fs.existsSync(marker);
  const shotExists = fs.existsSync(path.join(workDir, 'evil.png'));
  checks.smokeGate = { alive, markerExists, shotExists };
  await stop(child);
}

// 8. 卸载自定义安装 + 残留
{
  const uninstaller = path.join(customInstall, 'Uninstall 星码 CodeVerse.exe');
  checks.uninstallExit = fs.existsSync(uninstaller)
    ? spawnSync(uninstaller, ['/S'], { windowsHide: true, timeout: 180000 }).status
    : null;
  await waitFor(() => !fs.existsSync(installedExe), 30000, 1000);
  checks.uninstall = {
    dirExists: fs.existsSync(customInstall),
    residual: fs.existsSync(customInstall) ? fs.readdirSync(customInstall).slice(0, 20) : [],
  };
}

// 7. 默认安装路径 + 快捷方式（在自定义安装卸载之后跑，避免安装器被旧安装状态干扰）
{
  const defaultJson = path.join(outDir, 'default-install.json');
  fs.rmSync(defaultJson, { force: true });
  checks.defaultInstallExit = spawnSync(process.execPath, ['scripts/s3-01-default-install.mjs'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, CV_S3_PROFILE: path.join(workDir, 'profile-default') },
  }).status;
  checks.defaultPath = fs.existsSync(defaultJson) ? JSON.parse(fs.readFileSync(defaultJson, 'utf8')) : null;
}

fs.writeFileSync(path.join(outDir, 'install.json'), JSON.stringify({ info, checks }, null, 2));
fs.writeFileSync(
  path.join(outDir, 'SHA256SUMS-1.4.0.txt'),
  `${info.setup.sha256}  ${path.basename(info.setup.file)}\n${info.portable.sha256}  ${path.basename(info.portable.file)}\n`,
);

const ok =
  checks.installed &&
  checks.version?.hasVersion &&
  checks.legacy?.versionBefore === 2 &&
  checks.legacy?.filesAfter >= 2 &&
  checks.legacy?.workspaces &&
  checks.restart?.name === legacyProject.name &&
  checks.portable?.hasVersion &&
  checks.smokeGate?.alive &&
  !checks.smokeGate?.markerExists &&
  !checks.smokeGate?.shotExists &&
  checks.defaultPath?.installed &&
  checks.defaultPath?.desktopShortcut &&
  checks.defaultPath?.startMenuShortcut &&
  checks.defaultPath?.home &&
  checks.defaultPath?.version &&
  checks.defaultPath?.removed &&
  checks.defaultPath?.desktopShortcutRemoved &&
  checks.defaultPath?.startMenuShortcutRemoved &&
  checks.uninstall?.residual.length === 0;
console.log(`[s3-01] ${ok ? '全部通过' : '存在未通过项'}`);
if (!ok) process.exit(1);
