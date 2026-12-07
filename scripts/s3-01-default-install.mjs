/**
 * S3-01 子证据：默认安装路径 + 桌面/开始菜单快捷方式（独立进程，避免前序 app 进程干扰安装器）。
 *
 * 运行：node scripts/s3-01-default-install.mjs
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-package');
const setup = path.join(root, 'release', 'CodeVerse-Setup-1.4.0.exe');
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
const programsRoot = path.join(process.env.LOCALAPPDATA ?? '', 'Programs');
const desktopShortcut = path.join(process.env.USERPROFILE ?? '', 'Desktop', '星码 CodeVerse.lnk');
const startMenuShortcut = path.join(
  process.env.APPDATA ?? '',
  'Microsoft',
  'Windows',
  'Start Menu',
  'Programs',
  '星码 CodeVerse.lnk',
);
const checks = {};

const findDir = () => {
  if (!fs.existsSync(programsRoot)) return null;
  for (const name of fs.readdirSync(programsRoot)) {
    const dir = path.join(programsRoot, name);
    if (fs.existsSync(path.join(dir, exeName))) return dir;
  }
  return null;
};

// 清理上次残留，保证基线干净
const leftovers = findDir();
if (leftovers) {
  const uninstaller = path.join(leftovers, 'Uninstall 星码 CodeVerse.exe');
  if (fs.existsSync(uninstaller)) spawnSync(uninstaller, ['/S'], { windowsHide: true, timeout: 180000 });
  for (let i = 0; i < 30 && fs.existsSync(leftovers); i += 1) await sleep(1000);
  fs.rmSync(leftovers, { recursive: true, force: true });
}
fs.rmSync(desktopShortcut, { force: true });
fs.rmSync(startMenuShortcut, { force: true });
await sleep(2000);

checks.installExit = spawnSync(setup, ['/S'], { windowsHide: true, timeout: 180000 }).status;
let dir = null;
for (let i = 0; i < 30 && !dir; i += 1) {
  dir = findDir();
  if (!dir) await sleep(1000);
}
checks.dir = dir ?? '';
checks.installed = Boolean(dir);
checks.desktopShortcut = fs.existsSync(desktopShortcut);
checks.startMenuShortcut = fs.existsSync(startMenuShortcut);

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
  throw new Error('CDP 连接超时');
};

if (dir) {
  const env = { ...process.env, CODEVERSE_USER_DATA_DIR: process.env.CV_S3_PROFILE ?? path.join(root, '_codeverse-evidence-tmp', 's3-01-default-profile') };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(path.join(dir, exeName), ['--remote-debugging-port=9341', '--remote-allow-origins=*'], {
    cwd: dir,
    stdio: 'ignore',
    env,
  });
  const cdp = await connect(9341);
  await cdp.navigate('app://bundle/index.html?route=home');
  checks.home = /把代码/.test(await cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()"));
  checks.version = /1\.4\.0/.test(await cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()"));
  await cdp.shot(path.join(outDir, 's3-01-default-install-home.png'));
  await sleep(1200);
  cdp.send('Browser.close').catch(() => undefined);
  await sleep(1500);
  if (child.exitCode === null) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });

  const uninstaller = path.join(dir, 'Uninstall 星码 CodeVerse.exe');
  checks.uninstallExit = fs.existsSync(uninstaller)
    ? spawnSync(uninstaller, ['/S'], { windowsHide: true, timeout: 180000 }).status
    : null;
  for (let i = 0; i < 30 && fs.existsSync(dir); i += 1) await sleep(1000);
  checks.removed = !fs.existsSync(dir);
  await sleep(1500);
  checks.desktopShortcutRemoved = !fs.existsSync(desktopShortcut);
  checks.startMenuShortcutRemoved = !fs.existsSync(startMenuShortcut);
}

fs.writeFileSync(path.join(outDir, 'default-install.json'), JSON.stringify(checks, null, 2));
const ok =
  checks.installed &&
  checks.desktopShortcut &&
  checks.startMenuShortcut &&
  checks.home &&
  checks.version &&
  checks.removed &&
  checks.desktopShortcutRemoved &&
  checks.startMenuShortcutRemoved;
console.log('[s3-01-default]', JSON.stringify(checks));
process.exit(ok ? 0 : 1);
