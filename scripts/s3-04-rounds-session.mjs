/**
 * S3-04 补充：同一进程内 10 轮 run→cancel→rerun（每轮 GC 后采样 RSS/heap）。
 * 与 fresh-app 数据分开；用于判断跨轮是否有残留增长。
 * 运行：node scripts/s3-04-rounds-session.mjs
 */

import { spawn, spawnSync } from 'node:child_process';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-04');
const { workDir } = makeRunDirs('s3-04-session');
const setup = path.join(root, 'release', 'CodeVerse-Setup-1.4.0.exe');
const installDir = path.join(workDir, 'installed');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const withTimeout = (promise, ms, fallback) => Promise.race([promise, sleep(ms).then(() => fallback)]).catch(() => fallback);

if (!fs.existsSync(path.join(installDir, '星码 CodeVerse.exe'))) {
  spawnSync(setup, ['/S', `/D=${installDir}`], { windowsHide: true, timeout: 180000 });
  for (let i = 0; i < 30 && !fs.existsSync(path.join(installDir, '星码 CodeVerse.exe')); i += 1) await sleep(1000);
}
const appExe = path.join(installDir, '星码 CodeVerse.exe');
const env = { ...process.env, CODEVERSE_USER_DATA_DIR: path.join(workDir, 'profile') };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(appExe, ['--remote-debugging-port=9400', '--remote-allow-origins=*', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'], { cwd: installDir, stdio: 'ignore', env });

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

const cdp = await connect(9400);
if (!cdp) throw new Error('CDP 连接失败');
await cdp.send('Page.enable').catch(() => undefined);
await cdp.send('Page.navigate', { url: 'app://bundle/index.html?route=home' });
await sleep(700);

const rss = () => {
  const r = spawnSync('powershell', ['-NoProfile', '-Command', "(Get-Process | Where-Object { $_.ProcessName -eq '星码 CodeVerse' } | Measure-Object WorkingSet64 -Sum).Sum"], { encoding: 'utf8', windowsHide: true });
  return Number((r.stdout ?? '').trim()) || 0;
};
const heap = async () => (await withTimeout(cdp.send('Runtime.getHeapUsage'), 5000, { usedSize: 0 })).usedSize;
const breakdown = () => {
  const r = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq '星码 CodeVerse.exe' } | Select-Object ProcessId,ParentProcessId,CommandLine,WorkingSetSize | ConvertTo-Json -Compress",
    ],
    { encoding: 'utf8', windowsHide: true },
  );
  let list = [];
  try {
    const parsed = JSON.parse((r.stdout ?? '').trim() || '[]');
    list = Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    list = [];
  }
  const out = { main: 0, renderer: 0, gpu: 0, utility: 0, other: 0, total: 0, processes: [] };
  for (const item of list) {
    const bytes = Number(item.WorkingSetSize) || 0;
    const cmd = String(item.CommandLine ?? '').toLowerCase();
    const kind = cmd.includes('--type=renderer') ? 'renderer' : cmd.includes('--type=gpu-process') ? 'gpu' : cmd.includes('--type=utility') ? 'utility' : 'main';
    out[kind] += bytes;
    out.total += bytes;
    out.processes.push({ pid: item.ProcessId, kind, bytes });
  }
  return out;
};

const runId = () => cdp.eval("(document.querySelector('.editor-console')?.innerText.match(/(?:edit|compile)-[0-9a-z-]+/) ?? [''])[0]");
const runEnabled = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '运行'); return Boolean(b && !b.disabled); })()");
const stopReady = () => cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent)); return Boolean(b); })()");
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
const project = { name: 'S3-04 同会话 10 轮', language: 'c', entryId: 'main.c', files: [{ id: 'main.c', path: 'main.c', source }], stdin: '' };
const storage = JSON.stringify({ state: { project, activeId: 'main.c', workspaces: { c: { project, activeId: 'main.c' } } }, version: 2 });
await cdp.eval(`localStorage.setItem('codeverse:project', ${JSON.stringify(storage)}); true`);
await cdp.send('Page.navigate', { url: 'app://bundle/index.html?route=editor' });
await sleep(1200);

await cdp.send('HeapProfiler.enable').catch(() => undefined);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
const baselineBreakdown = breakdown();
const baseline = { rssBytes: rss(), heapBytes: await heap() };
let peakRss = baseline.rssBytes;
const sampler = setInterval(() => {
  const value = rss();
  if (value > peakRss) peakRss = value;
}, 400);

const rounds = [];
for (let i = 0; i < 10; i += 1) {
  for (let k = 0; k < 60 && !(await runEnabled()); k += 1) await sleep(150);
  const stopClickMs = await cdp.eval(`(async () => {
    const find = (re) => [...document.querySelectorAll('button')].find((b) => re.test(b.textContent));
    const run = find(/^运行$/);
    if (!run) return -9;
    const t0 = performance.now();
    run.click();
    for (let i = 0; i < 200; i += 1) {
      await new Promise((r) => setTimeout(r, 10));
      const stop = find(/停止/);
      if (stop) {
        stop.click();
        return performance.now() - t0;
      }
    }
    return -1;
  })()`);
  const stopClicked = typeof stopClickMs === 'number' && stopClickMs >= 0;
  let cancelMs = -1;
  if (stopClicked) {
    const t0 = Date.now();
    for (let j = 0; j < 150; j += 1) {
      await sleep(20);
      if (/已取消|已停止/.test((await bodyText()) ?? '')) {
        cancelMs = Date.now() - t0;
        break;
      }
    }
  }
  for (let k = 0; k < 60 && !(await runEnabled()); k += 1) await sleep(150);
  const beforeRunId = await runId();
  const tRun = Date.now();
  await clickRun();
  let rerunMs = -1;
  for (let k = 0; k < 200; k += 1) {
    await sleep(40);
    const now = await runId();
    if (now && now !== beforeRunId) {
      rerunMs = Date.now() - tRun;
      break;
    }
  }
  await sleep(300);
  await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
  const sample = { rssBytes: rss(), heapBytes: await heap() };
  rounds.push({ round: i + 1, stopClicked, cancelMs, rerunMs, rssBytes: sample.rssBytes, heapBytes: sample.heapBytes });
  console.log(`[s3-04-session] round ${i + 1}`, JSON.stringify({ stopClicked, cancelMs, rerunMs, rss: sample.rssBytes, heap: sample.heapBytes }));
}
clearInterval(sampler);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
const finalBreakdown = breakdown();
const final = { rssBytes: rss(), heapBytes: await heap() };
await cdp.send('Page.navigate', { url: 'app://bundle/index.html?route=home' }).catch(() => undefined);
await sleep(4000);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
const afterReloadBreakdown = breakdown();
const afterReload = { rssBytes: rss(), heapBytes: await heap() };
const result = {
  baseline,
  baselineBreakdown,
  final,
  finalBreakdown,
  afterReload,
  afterReloadBreakdown,
  peakRssBytes: peakRss,
  rounds,
  note: '同一进程 10 轮；每轮 GC 后采样；RSS=星码 CodeVerse WorkingSet 合计；heap=CDP getHeapUsage；round=运行→停止→重跑',
};
fs.writeFileSync(path.join(outDir, 's3-04-rounds-session.json'), JSON.stringify(result, null, 2));
const ok = rounds.filter((r) => r.stopClicked && r.cancelMs >= 0).length === 10 && rounds.filter((r) => r.rerunMs >= 0).length === 10;
console.log('[s3-04-session] summary', JSON.stringify({ baseline, final, peakRssBytes: peakRss, ok }));
spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
process.exit(ok ? 0 : 1);
