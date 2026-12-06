import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { makeRunDirs } from './_evidenceTmp.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electron = require('electron');
const port = 9531;
const { profileDir: profile } = makeRunDirs('variant-e2e');
const env = { ...process.env, NODE_ENV: 'production' };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, ['.', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`], {
  cwd: root,
  stdio: 'ignore',
  env,
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function target() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((item) => item.type === 'page');
      if (page) return page;
    } catch {
      // app still starting
    }
    await wait(250);
  }
  throw new Error('Electron CDP did not start');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    let seq = 0;
    const pending = new Map();
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      const handler = pending.get(message.id);
      if (handler) {
        pending.delete(message.id);
        handler(message);
      }
    };
    socket.onerror = reject;
    socket.onopen = () => {
      resolve({
        close: () => socket.close(),
        eval: (expression) =>
          new Promise((done) => {
            const id = ++seq;
            pending.set(id, (message) => done(message.result?.result?.value));
            socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
          }),
      });
    };
  });
}

async function main() {
  if (!fs.existsSync(path.join(root, 'dist', 'renderer', 'index.html'))) {
    throw new Error('dist missing; run pnpm build first');
  }
  const page = await target();
  const cdp = await connect(page.webSocketDebuggerUrl);
  const nav = async (query) => {
    await cdp.eval(`location.href='app://bundle/index.html?${query}'`);
    await wait(2800);
  };
  const active = () => cdp.eval(`Array.from(document.querySelectorAll('.algo-variant-switch__item')).find((b) => b.classList.contains('is-active'))?.textContent`);
  const search = () => cdp.eval('location.search');

  await nav('route=algorithm&id=sort/count');
  await cdp.eval(`Array.from(document.querySelectorAll('.algo-variant-switch__item')).find((b) => b.textContent.includes('vector'))?.click()`);
  await wait(1200);
  if (!(await search()).includes('variant=vector')) throw new Error('click did not write variant URL');
  if ((await active()) !== 'vector 写法') throw new Error('vector variant not active');

  await cdp.eval('location.reload()');
  await wait(2800);
  if (!(await search()).includes('variant=vector') || (await active()) !== 'vector 写法') throw new Error('reload lost variant');

  await cdp.eval('history.back()');
  await wait(1000);
  if ((await search()).includes('variant=') || (await active()) !== '数组版') throw new Error('back did not restore array variant');

  await nav('route=algorithm&id=sort/count&variant=foo');
  await wait(500);
  if ((await search()).includes('variant=') || (await active()) !== '数组版') throw new Error('invalid variant was not normalized');

  await nav('route=algorithm&id=sort/count&variant=vector');
  await cdp.eval(`Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('去编辑器'))?.click()`);
  await wait(2600);
  const editorText = await cdp.eval('document.body.innerText');
  if (!editorText.includes('main-vector.cpp')) throw new Error('editor did not import main-vector.cpp');

  cdp.close();
  console.log('variant E2E passed: click URL, reload, back, invalid fallback, editor import');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    child.kill();
    await wait(300);
    fs.rmSync(profile, { recursive: true, force: true });
  });
