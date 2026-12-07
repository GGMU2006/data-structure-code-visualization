/**
 * S3-04 补充：10 轮「fresh app → 运行 → 取消 → 重跑」。
 * 每轮独立进程，避免取消后状态残留导致“停止”按钮消失；逐轮记录 cancel/rerun、RSS、heap、峰值。
 * 运行：node scripts/s3-04-rounds-fresh.mjs
 */

import { spawn, spawnSync } from 'node:child_process';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-04');
fs.mkdirSync(outDir, { recursive: true });
const { workDir } = makeRunDirs('s3-04-fresh');
const setup = path.join(root, 'release', 'CodeVerse-Setup-1.4.0.exe');
const installDir = path.join(workDir, 'installed');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const withTimeout = (promise, ms, fallback) => Promise.race([promise, sleep(ms).then(() => fallback)]).catch(() => fallback);

if (!fs.existsSync(path.join(installDir, '星码 CodeVerse.exe'))) {
  spawnSync(setup, ['/S', `/D=${installDir}`], { windowsHide: true, timeout: 180000 });
  for (let i = 0; i < 30 && !fs.existsSync(path.join(installDir, '星码 CodeVerse.exe')); i += 1) await sleep(1000);
}
const appExe = path.join(installDir, '星码 CodeVerse.exe');

const rss = () => {
  const r = spawnSync('powershell', ['-NoProfile', '-Command', "(Get-Process | Where-Object { $_.ProcessName -eq '星码 CodeVerse' } | Measure-Object WorkingSet64 -Sum).Sum"], { encoding: 'utf8', windowsHide: true });
  return Number((r.stdout ?? '').trim()) || 0;
};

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
    return withTimeout(this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }).then((r) => r.result?.value), 8000, undefined);
  }
}

const connect = async (port) => {
  for (let i = 0; i < 250; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((x) => x.type === 'page');
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => {
          ws.addEventListener('open', res, { once: true });
          ws.addEventListener('error', rej, { once: true });
        });
        return new Cdp(ws);
      }
    } catch {
      // wait
    }
    await sleep(150);
  }
  return null;
};

const source = `#include <iostream>
using namespace std;
int main(){
  int s = 0;
  for (int i = 0; i < 200000; i++) { for (int j = 0; j < 10; j++) { s += i + j; } }
  cout << s << endl;
  return 0;
}`;
const project = { name: 'S3-04 fresh 10 轮', language: 'c', entryId: 'main.c', files: [{ id: 'main.c', path: 'main.c', source }], stdin: '' };
const storage = JSON.stringify({ state: { project, activeId: 'main.c', workspaces: { c: { project, activeId: 'main.c' } } }, version: 2 });

const rounds = [];
for (let i = 0; i < 10; i += 1) {
  const port = 9390 + i;
  const profile = path.join(workDir, `profile-${i}`);
  const env = { ...process.env, CODEVERSE_USER_DATA_DIR: profile };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(appExe, [`--remote-debugging-port=${port}`, '--remote-allow-origins=*', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'], { cwd: installDir, stdio: 'ignore', env });
  const cdp = await connect(port);
  if (!cdp) throw new Error(`CDP 连接失败 round ${i + 1}`);
  await cdp.send('Page.enable').catch(() => undefined);
  await cdp.send('Page.navigate', { url: 'app://bundle/index.html?route=home' });
  await cdp.eval("document.readyState === 'complete'");
  await sleep(600);
  await cdp.eval(`localStorage.setItem('codeverse:project', ${JSON.stringify(storage)}); true`);
  await cdp.send('Page.navigate', { url: 'app://bundle/index.html?route=editor' });
  await sleep(1200);
  await cdp.send('HeapProfiler.enable').catch(() => undefined);
  await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);

  let peakRss = rss();
  const sampler = setInterval(() => {
    const value = rss();
    if (value > peakRss) peakRss = value;
  }, 1000);
  const heap = async () => (await withTimeout(cdp.send('Runtime.getHeapUsage'), 5000, { usedSize: 0 })).usedSize;
  const before = { rssBytes: rss(), heapBytes: await heap() };
  const runId = () => cdp.eval("(document.querySelector('.editor-console')?.innerText.match(/(?:edit|compile)-[0-9a-z-]+/) ?? [''])[0]");
  const stopReady = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent)); return Boolean(b && !b.disabled); })()");
  const bodyText = () => cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()");
  const clickRun = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '运行'); if (!b) return false; b.click(); return true; })()");
  const clickStop = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent)); if (!b) return false; b.click(); return true; })()");

  await clickRun();
  let stopClicked = false;
  let cancelMs = -1;
  for (let k = 0; k < 60; k += 1) {
    await sleep(30);
    if (await stopReady()) {
      const t0 = Date.now();
      await clickStop();
      stopClicked = true;
      for (let j = 0; j < 120; j += 1) {
        await sleep(30);
        if (/已取消|已停止/.test((await bodyText()) ?? '')) {
          cancelMs = Date.now() - t0;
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
  for (let k = 0; k < 160; k += 1) {
    await sleep(30);
    const now = await runId();
    if (now && now !== beforeRunId) {
      rerunMs = Date.now() - tRun;
      break;
    }
  }
  await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
  const after = { rssBytes: rss(), heapBytes: await heap() };
  clearInterval(sampler);
  rounds.push({ round: i + 1, stopClicked, cancelMs, rerunMs, before, after, peakRssBytes: peakRss });
  console.log(`[s3-04-fresh] round ${i + 1}`, JSON.stringify({ stopClicked, cancelMs, rerunMs, peakRssBytes: peakRss }));
  spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  await sleep(600);
}

const cancelled = rounds.filter((r) => r.stopClicked && r.cancelMs >= 0).length;
const rerun = rounds.filter((r) => r.rerunMs >= 0).length;
const result = {
  rounds,
  summary: {
    rounds: rounds.length,
    cancelled,
    rerun,
    cancelP50: rounds.filter((r) => r.cancelMs >= 0).map((r) => r.cancelMs).sort((a, b) => a - b)[4] ?? null,
    peakRssBytes: Math.max(...rounds.map((r) => r.peakRssBytes)),
  },
  note: 'fresh app 每轮；RSS=星码 CodeVerse WorkingSet 合计（1s 采样峰值）；heap=CDP getHeapUsage（GC 后）；cancel=点击停止→出现已取消/已停止；rerun=再次运行→runId 变化',
};
fs.writeFileSync(path.join(outDir, 's3-04-rounds.json'), JSON.stringify(result, null, 2));
console.log('[s3-04-fresh] summary', JSON.stringify(result.summary));
process.exit(cancelled === 10 && rerun === 10 ? 0 : 1);
