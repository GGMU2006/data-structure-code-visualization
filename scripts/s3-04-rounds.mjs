/**
 * S3-04 补充：10 轮运行/取消/重跑（轻量程序，避免渲染器被大 trace 拖死）。
 * 逐轮记录 cancel/rerun 时延、RSS、JS heap；250ms 采样峰值 RSS。
 * 运行：node scripts/s3-04-rounds.mjs
 */

import { spawn, spawnSync } from 'node:child_process';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-04');
fs.mkdirSync(outDir, { recursive: true });
const { workDir } = makeRunDirs('s3-04-rounds');
const setup = path.join(root, 'release', 'CodeVerse-Setup-1.4.0.exe');
const installDir = path.join(workDir, 'installed');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const withTimeout = (promise, ms, fallback) =>
  Promise.race([promise, sleep(ms).then(() => fallback)]).catch(() => fallback);

if (!fs.existsSync(path.join(installDir, '星码 CodeVerse.exe'))) {
  spawnSync(setup, ['/S', `/D=${installDir}`], { windowsHide: true, timeout: 180000 });
  for (let i = 0; i < 30 && !fs.existsSync(path.join(installDir, '星码 CodeVerse.exe')); i += 1) await sleep(1000);
}
const appExe = path.join(installDir, '星码 CodeVerse.exe');
const profile = path.join(workDir, 'profile');
const env = { ...process.env, CODEVERSE_USER_DATA_DIR: profile };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(appExe, ['--remote-debugging-port=9381', '--remote-allow-origins=*', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'], { cwd: installDir, stdio: 'ignore', env });

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const m = JSON.parse(String(event.data));
      const p = this.pending.get(m.id);
      if (p) {
        this.pending.delete(m.id);
        if (m.error) p.reject(new Error(m.error.message));
        else p.resolve(m.result);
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
    return withTimeout(
      this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }).then((r) => r.result?.value),
      8000,
      undefined,
    );
  }
  async navigate(url) {
    await this.send('Page.enable').catch(() => undefined);
    await this.send('Page.navigate', { url });
    for (let i = 0; i < 120; i += 1) {
      await sleep(150);
      if (await this.eval("document.readyState === 'complete' && document.body.innerText.length > 100")) {
        await sleep(500);
        return;
      }
    }
  }
}

let cdp;
for (let i = 0; i < 200; i += 1) {
  try {
    const list = await (await fetch('http://127.0.0.1:9381/json/list')).json();
    const page = list.find((x) => x.type === 'page');
    if (page) {
      const ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((res, rej) => {
        ws.addEventListener('open', res, { once: true });
        ws.addEventListener('error', rej, { once: true });
      });
      cdp = new Cdp(ws);
      break;
    }
  } catch {
    // wait
  }
  await sleep(150);
}
if (!cdp) throw new Error('CDP 连接失败');

const rss = () => {
  const r = spawnSync('powershell', ['-NoProfile', '-Command', "(Get-Process | Where-Object { $_.ProcessName -eq '星码 CodeVerse' } | Measure-Object WorkingSet64 -Sum).Sum"], { encoding: 'utf8', windowsHide: true });
  return Number((r.stdout ?? '').trim()) || 0;
};
const heap = async () => (await withTimeout(cdp.send('Runtime.getHeapUsage'), 5000, { usedSize: 0 })).usedSize;
const runId = () => cdp.eval("(document.querySelector('.editor-console')?.innerText.match(/(?:edit|compile)-[0-9a-z-]+/) ?? [''])[0]");
const stopReady = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent)); return Boolean(b && !b.disabled); })()");
const bodyText = () => cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()");
const clickRun = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '运行'); if (!b) return false; b.click(); return true; })()");
const clickStop = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent)); if (!b) return false; b.click(); return true; })()");

const source = `#include <iostream>
using namespace std;
int main(){
  int s = 0;
  for (int i = 0; i < 200000; i++) { for (int j = 0; j < 10; j++) { s += i + j; } }
  cout << s << endl;
  return 0;
}`;
const project = { name: 'S3-04 10 轮', language: 'c', entryId: 'main.c', files: [{ id: 'main.c', path: 'main.c', source }], stdin: '' };
const storage = JSON.stringify({ state: { project, activeId: 'main.c', workspaces: { c: { project, activeId: 'main.c' } } }, version: 2 });
await cdp.navigate('app://bundle/index.html?route=home');
await cdp.eval(`localStorage.setItem('codeverse:project', ${JSON.stringify(storage)}); true`);
await cdp.navigate('app://bundle/index.html?route=editor');
await sleep(800);

await cdp.send('HeapProfiler.enable').catch(() => undefined);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
const before = { rssBytes: rss(), heapBytes: await heap() };
let peakRss = before.rssBytes;
const sampler = setInterval(() => {
  const value = rss();
  if (value > peakRss) peakRss = value;
}, 250);

const rounds = [];
for (let i = 0; i < 10; i += 1) {
  const t0 = Date.now();
  await clickRun();
  let stopClicked = false;
  let cancelMs = -1;
  for (let k = 0; k < 20; k += 1) {
    await sleep(50);
    if (await stopReady()) {
      const tStop = Date.now();
      await clickStop();
      stopClicked = true;
      for (let j = 0; j < 40; j += 1) {
        await sleep(50);
        if (/已取消|已停止/.test((await bodyText()) ?? '')) {
          cancelMs = Date.now() - tStop;
          break;
        }
      }
      break;
    }
  }
  const beforeRunId = await runId();
  const tRun = Date.now();
  await clickRun();
  let rerunMs = -1;
  for (let k = 0; k < 100; k += 1) {
    await sleep(50);
    const now = await runId();
    if (now && now !== beforeRunId) {
      rerunMs = Date.now() - tRun;
      break;
    }
  }
  await sleep(200);
  const round = { round: i + 1, stopClicked, cancelMs, rerunMs, totalMs: Date.now() - t0, rssBytes: rss(), heapBytes: await heap() };
  rounds.push(round);
  console.log(`[s3-04-rounds] round ${i + 1}`, JSON.stringify({ stopClicked, cancelMs, rerunMs }));
}
clearInterval(sampler);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
const after = { rssBytes: rss(), heapBytes: await heap() };
const result = { before, after, peakRssBytes: peakRss, rounds, note: 'RSS=星码 CodeVerse WorkingSet 合计；250ms 采样峰值；round=运行→停止→重跑' };
fs.writeFileSync(path.join(outDir, 's3-04-rounds.json'), JSON.stringify(result, null, 2));
console.log('[s3-04-rounds]', JSON.stringify({ before, after, peakRssBytes: peakRss }));
spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
process.exit(0);
