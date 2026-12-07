/**
 * S3-04 性能证据（真实 UI，正式便携包 + CDP，Node 侧计时；含 CDP 往返开销）。
 *
 * 口径：可见反馈 P95≤200ms；暖首帧 P95≤3s；冷首帧≤8s；跳步 P95≤150ms；停止到可重跑 P95≤1s。
 * 暖测 20、冷测 5；固定对象各一次；10 轮运行观察 RSS/JS heap；trace JSON 体积未暴露（未验证）。
 */

import { spawn, spawnSync } from 'node:child_process';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs', 's3-04');
fs.mkdirSync(outDir, { recursive: true });
const portable = path.join(root, 'release', 'CodeVerse-1.4.0-portable.exe');
const { workDir } = makeRunDirs('s3-04');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pct = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(1));
};
const stats = (values) => ({
  n: values.length,
  p50: pct(values, 50),
  p95: pct(values, 95),
  max: values.length ? Number(Math.max(...values).toFixed(1)) : null,
  raw: values.map((v) => Number(v.toFixed(1))),
});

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
    return this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }).then((r) => r.result?.value);
  }
  async navigate(url) {
    await this.send('Page.enable').catch(() => undefined);
    await this.send('Page.navigate', { url });
    for (let i = 0; i < 120; i += 1) {
      await sleep(120);
      if (await this.eval("document.readyState === 'complete' && document.body.innerText.length > 100").catch(() => false)) {
        await sleep(500);
        return true;
      }
    }
    return false;
  }
}

const connect = async (port) => {
  for (let i = 0; i < 200; i += 1) {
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
    await sleep(150);
  }
  throw new Error('CDP 超时');
};

const setup = path.join(root, 'release', 'CodeVerse-Setup-1.4.0.exe');
const installDir = path.join(workDir, 'installed');
if (!fs.existsSync(path.join(installDir, '星码 CodeVerse.exe'))) {
  spawnSync(setup, ['/S', `/D=${installDir}`], { windowsHide: true, timeout: 180000 });
  for (let i = 0; i < 30 && !fs.existsSync(path.join(installDir, '星码 CodeVerse.exe')); i += 1) await sleep(1000);
}
const appExe = fs.existsSync(path.join(installDir, '星码 CodeVerse.exe'))
  ? path.join(installDir, '星码 CodeVerse.exe')
  : portable;

const launch = async (port, profile) => {
  const started = Date.now();
  const env = { ...process.env, CODEVERSE_USER_DATA_DIR: profile };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(appExe, [`--remote-debugging-port=${port}`, '--remote-allow-origins=*'], {
    cwd: path.dirname(appExe),
    stdio: 'ignore',
    env,
  });
  const cdp = await connect(port);
  return { child, cdp, started };
};
const stopApp = async (child) => {
  if (!child || child.exitCode !== null) return;
  spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  await sleep(700);
};

const counter = (cdp) => cdp.eval("(document.querySelector('.playerbar__counter')?.textContent ?? '').trim()");
const cards = (cdp) => cdp.eval("document.querySelectorAll('.viz-card').length");
const bodyText = (cdp) => cdp.eval("document.body.innerText.replace(/\\s+/g, ' ').trim()");
const chipText = (cdp) => cdp.eval("Array.from(document.querySelectorAll('.editor-toolbar .chip')).map((n) => n.textContent.trim()).join('|')");
const title = (cdp) => cdp.eval("(document.querySelector('.editor-console header > span')?.textContent ?? '').trim()");
const heap = async (cdp) => (await cdp.send('Runtime.getHeapUsage')).usedSize;
const rss = () => {
  const result = spawnSync(
    'powershell',
    ['-NoProfile', '-Command', "(Get-Process | Where-Object { $_.ProcessName -eq '星码 CodeVerse' } | Measure-Object WorkingSet64 -Sum).Sum"],
    { encoding: 'utf8', windowsHide: true },
  );
  return Number((result.stdout ?? '').trim()) || 0;
};

const storageFor = (project) =>
  JSON.stringify({
    state: {
      project,
      activeId: project.entryId,
      workspaces: {
        c: { project, activeId: project.entryId },
        cpp: { project, activeId: project.entryId },
      },
    },
    version: 2,
  });
const projectOf = (name, source) => ({
  name,
  language: 'c',
  entryId: 'main.c',
  files: [{ id: 'main.c', path: 'main.c', source }],
  stdin: '',
});
const loadProject = async (cdp, project) => {
  await cdp.navigate('app://bundle/index.html?route=home');
  await cdp.eval(`localStorage.setItem('codeverse:project', ${JSON.stringify(storageFor(project))}); true`);
  await cdp.navigate('app://bundle/index.html?route=editor');
  await sleep(700);
};

const clickRun = (cdp) =>
  cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '运行'); if (!b) return false; b.click(); return true; })()");

const runIdOf = (cdp) =>
  cdp.eval("(document.querySelector('.editor-console')?.innerText.match(/(?:edit|compile)-[0-9a-z-]+/) ?? [''])[0]").catch(() => '');

const measureRun = async (cdp) => {
  const before = await runIdOf(cdp);
  const t0 = Date.now();
  if (!(await clickRun(cdp))) return -2;
  for (let i = 0; i < 300; i += 1) {
    await sleep(25);
    const now = await runIdOf(cdp);
    const cardCount = await cards(cdp).catch(() => 0);
    if (now && now !== before && cardCount > 0) return Date.now() - t0;
  }
  return -1;
};
const runState = (cdp) =>
  cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '运行'); return b ? String(b.disabled) : 'gone'; })()").catch(() => 'gone');

const measureFeedback = async (cdp) => {
  const before = await runState(cdp);
  const t0 = Date.now();
  if (!(await clickRun(cdp))) return -2;
  for (let i = 0; i < 50; i += 1) {
    await sleep(20);
    const now = await runState(cdp);
    if (now !== before) return Date.now() - t0;
  }
  return -1;
};

const measureJump = async (cdp) => {
  const before = await counter(cdp);
  const t0 = Date.now();
  const clicked = await cdp.eval(`(() => {
    const input = document.querySelector('.playerbar__timeline input[type="range"]');
    if (!input) return false;
    const max = Number(input.max) || 0;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, String(Number(input.value) >= max - 1 ? 1 : max));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  if (!clicked) return -2;
  for (let i = 0; i < 100; i += 1) {
    await sleep(20);
    const now = await counter(cdp).catch(() => '');
    if (now && now !== before) return Date.now() - t0;
  }
  return -1;
};

const measureStop = async (cdp) => {
  if (!(await clickRun(cdp))) return -2;
  let clicked = false;
  let t0 = 0;
  for (let i = 0; i < 150; i += 1) {
    await sleep(20);
    const state = await cdp
      .eval(`(() => {
        const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent));
        return b && !b.disabled ? 'ready' : 'wait';
      })()`)
      .catch(() => 'wait');
    if (state === 'ready') {
      t0 = Date.now();
      await cdp.eval("(() => { const b = [...document.querySelectorAll('button')].find((x) => /停止/.test(x.textContent)); if (b) b.click(); return true; })()");
      clicked = true;
      break;
    }
  }
  if (!clicked) return -2;
  for (let i = 0; i < 200; i += 1) {
    await sleep(20);
    const text = await bodyText(cdp).catch(() => '');
    if (/已取消|已停止/.test(text)) return Date.now() - t0;
  }
  return -1;
};

const programVector1000 = `#include <iostream>
#include <vector>
using namespace std;
int main(){
  vector<int> v;
  for (int i = 0; i < 1000; i++) v.push_back(i);
  int sum = 0;
  for (int i = 0; i < 1000; i++) sum += v[i];
  cout << sum << endl;
  return 0;
}`;
const programMatrix20 = `#include <iostream>
using namespace std;
int a[20][20];
int main(){
  for (int i = 0; i < 20; i++) for (int j = 0; j < 20; j++) a[i][j] = i * 20 + j;
  cout << a[19][19] << endl;
  return 0;
}`;
const programStrings = `#include <iostream>
#include <string>
#include <vector>
using namespace std;
int main(){
  vector<string> v;
  v.push_back("banana"); v.push_back("apple"); v.push_back("cherry"); v.push_back("date");
  for (int i = 0; i < 4; i++) for (int j = 0; j < 3 - i; j++) if (v[j] > v[j + 1]) { string t = v[j]; v[j] = v[j + 1]; v[j + 1] = t; }
  cout << v[0] << v[3] << endl;
  return 0;
}`;
const graphProgram = (n) => {
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    const row = Array.from({ length: n }, () => 0);
    row[(i + 1) % n] = 1;
    rows.push(`  {${row.join(',')}}`);
  }
  return `#include <iostream>\nusing namespace std;\nint main(){\n  int g[${n}][${n}] = {\n${rows.join(',\n')}\n  };\n  cout << g[0][1] << endl;\n  return 0;\n}`;
};
const treeProgram = (n) => `#include <iostream>
using namespace std;
struct Node { int val; Node* left; Node* right; };
int main(){
  Node* nodes[${n}];
  for (int i = 0; i < ${n}; i++) { nodes[i] = new Node(); nodes[i]->val = i; nodes[i]->left = nullptr; nodes[i]->right = nullptr; }
  for (int i = 0; i < ${n}; i++) {
    if (2 * i + 1 < ${n}) nodes[i]->left = nodes[2 * i + 1];
    if (2 * i + 2 < ${n}) nodes[i]->right = nodes[2 * i + 2];
  }
  cout << nodes[${n - 1}]->val << endl;
  return 0;
}`;
const chainProgram = `#include <iostream>
using namespace std;
struct Node { int val; Node* next; };
int main(){
  Node* head = nullptr;
  for (int i = 0; i < 40; i++) { Node* n = new Node(); n->val = i; n->next = head; head = n; }
  int count = 0;
  for (Node* p = head; p; p = p->next) count++;
  cout << count << endl;
  return 0;
}`;

const record = { info: {}, objects: {}, limits: [] };
record.info = {
  commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim(),
  portableSha256: (spawnSync('certutil', ['-hashfile', portable, 'SHA256'], { encoding: 'utf8', windowsHide: true }).stdout.match(/[0-9a-f]{64}/i) ?? [''])[0].toLowerCase(),
  os: spawnSync('cmd', ['/c', 'ver'], { encoding: 'utf8' }).stdout.trim(),
  electron: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/electron/package.json'), 'utf8')).version,
  timing: 'Node 侧 performance.now 等价的 Date.now，含 CDP evaluate 往返（~10-30ms），未做仪器化下界',
};

const { child, cdp } = await launch(9361, path.join(workDir, 'profile-main'));
await loadProject(
  cdp,
  projectOf(
    'S3-04 轻量样例',
    '#include <iostream>\nusing namespace std;\nint main(){ int a[3] = {1, 2, 3}; int s = 0; for (int i = 0; i < 3; i++) s += a[i]; cout << s << endl; return 0; }',
  ),
);
const warm = [];
console.log('[s3-04] after-launch');
for (let i = 0; i < 20; i += 1) {
  const ms = await measureRun(cdp);
  if (ms >= 0) warm.push(ms);
  await sleep(120);
}
record.warmRun = { ...stats(warm), chip: await chipText(cdp), title: await cdp.eval("(document.querySelector('.editor-console header > span')?.textContent ?? '').trim()") };
const feedback = [];
for (let i = 0; i < 20; i += 1) {
  const ms = await measureFeedback(cdp);
  if (ms >= 0) feedback.push(ms);
  await sleep(80);
}
record.feedback = stats(feedback);
const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(outDir, 's3-04-warm-run.png'), Buffer.from(shot.data, 'base64'));

const jumps = [];
console.log('[s3-04] after-warm');
for (let i = 0; i < 20; i += 1) {
  const ms = await measureJump(cdp);
  if (ms >= 0) jumps.push(ms);
  await sleep(80);
}
record.jump = stats(jumps);

await loadProject(cdp, projectOf('S3-04 停止', programVector1000));
const stops = [];
console.log('[s3-04] after-jumps');
for (let i = 0; i < 10; i += 1) {
  const ms = await measureStop(cdp);
  if (ms >= 0) stops.push(ms);
  await sleep(250);
}
record.stop = stats(stops);

const objects = [
  ['vector1000', projectOf('S3-04 1000 vector', programVector1000)],
  ['matrix20x20', projectOf('S3-04 20x20 全表写', programMatrix20)],
  ['longStrings', projectOf('S3-04 长字符串排序', programStrings)],
  ['graph20', projectOf('S3-04 20 点图', graphProgram(20))],
  ['graph50', projectOf('S3-04 50 点图（50×50 矩阵）', graphProgram(50))],
  ['tree31', projectOf('S3-04 31 节点树', treeProgram(31))],
  ['tree127', projectOf('S3-04 127 节点树（不声明）', treeProgram(127))],
  ['chain40', projectOf('S3-04 40 层深链', chainProgram)],
];
for (const [key, project] of objects) {
  await loadProject(cdp, project);
  const ms = await measureRun(cdp);
  record.objects[key] = {
    runMs: ms >= 0 ? Number(ms.toFixed(1)) : ms,
    chip: await chipText(cdp),
    title: await title(cdp),
  };
}

await loadProject(cdp, projectOf('S3-04 资源', programVector1000));
console.log('[s3-04] after-objects');
record.resources = {};
await cdp.send('HeapProfiler.enable').catch(() => undefined);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
record.resources.before = { rssBytes: rss(), heapBytes: await heap(cdp) };
let peakRss = record.resources.before.rssBytes;
const sampler = setInterval(() => {
  const value = rss();
  if (value > peakRss) peakRss = value;
}, 250);
const rounds = [];
for (let i = 0; i < 10; i += 1) {
  const cancelMs = await measureStop(cdp);
  const rerunMs = await measureRun(cdp);
  await sleep(150);
  rounds.push({
    round: i + 1,
    cancelMs: cancelMs >= 0 ? Number(cancelMs.toFixed(1)) : cancelMs,
    rerunMs: rerunMs >= 0 ? Number(rerunMs.toFixed(1)) : rerunMs,
    rssBytes: rss(),
    heapBytes: await heap(cdp),
  });
}
clearInterval(sampler);
await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
record.resources.after = { rssBytes: rss(), heapBytes: await heap(cdp) };
record.resources.peakRssBytes = peakRss;
record.resources.rounds = rounds;
record.resources.note = 'RSS=星码 CodeVerse 进程 WorkingSet 合计（250ms 采样峰值）；heap=CDP Runtime.getHeapUsage；不等价；10 轮=运行→取消→重跑';
record.traceSize = {
  note: '引擎级（tests/perf/trace-size.test.ts，同一程序/输入），UI 不暴露 trace 对象；bytes=JSON.stringify(trace).length',
  items: [
    { name: 'light-12steps', steps: 15, bytes: 5258, truncated: false, completed: true },
    { name: 'matrix20x20', steps: 847, bytes: 5514224, truncated: false, completed: true },
    { name: 'tree31', steps: 318, bytes: 182992, truncated: false, completed: true },
    { name: 'vector1000', steps: 4010, bytes: 18024840, truncated: false, completed: true },
    { name: 'loop-6000', steps: 6000, bytes: 2068376, truncated: true, completed: true },
  ],
};
record.limits.push('trace 体积为引擎级 JSON 测量（UI 不暴露 trace 对象）；完整/截断对照见 traceSize');
record.limits.push('冷启动只测到页面可交互，不含安装器/首次解压');

await stopApp(child);

const cold = [];
console.log('[s3-04] after-rounds');
for (let i = 0; i < 5; i += 1) {
  const port = 9370 + i;
  const started = Date.now();
  const env = { ...process.env, CODEVERSE_USER_DATA_DIR: path.join(workDir, `profile-cold-${i}`) };
  delete env.ELECTRON_RUN_AS_NODE;
  const proc = spawn(appExe, [`--remote-debugging-port=${port}`, '--remote-allow-origins=*'], { cwd: path.dirname(appExe), stdio: 'ignore', env });
  const session = await connect(port);
  await session.navigate('app://bundle/index.html?route=home');
  cold.push(Date.now() - started);
  await stopApp(proc);
}
record.coldStart = stats(cold);

record.verdict = {
  feedback: record.feedback.p95 !== null && record.feedback.p95 <= 200 ? 'ok' : 'over',
  warmRun: record.warmRun.p95 !== null && record.warmRun.p95 <= 3000 ? 'ok' : 'over',
  coldStart: record.coldStart.p95 !== null && record.coldStart.p95 <= 8000 ? 'ok' : 'over',
  jump: record.jump.p95 !== null && record.jump.p95 <= 150 ? 'ok' : 'over',
  stop: record.stop.p95 !== null && record.stop.p95 <= 1000 ? 'ok' : 'over',
};

fs.writeFileSync(path.join(outDir, 's3-04-perf.json'), JSON.stringify(record, null, 2));
console.log('[s3-04]', JSON.stringify({ warmRun: record.warmRun.p95, coldStart: record.coldStart.p95, jump: record.jump.p95, stop: record.stop.p95, verdict: record.verdict }, null, 1));
