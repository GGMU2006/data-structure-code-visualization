/**
 * S2-07 旧工程与页面回归证据。
 *
 * 覆盖：
 * - 旧版（v1 扁平）工程存储被迁移并按语言进入 workspaces，工程可直接运行；
 * - 主要页面路由逐个点击，页面有内容、导航高亮跟随、无崩溃。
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
const { workDir, profileDir } = makeRunDirs('s2-07');

const legacySource = `#include <stdio.h>
int main() {
    int n = 3;
    for (int i = 0; i < n; i++) {
        printf("legacy %d\\n", i);
    }
    return 0;
}
`;

const legacyProject = {
  name: '旧工程 2025',
  language: 'c',
  entryId: 'main.c',
  files: [{ id: 'main.c', path: 'main.c', source: legacySource }],
  stdin: '',
};

const CASES = [
  {
    file: 's2-07-legacy-project.png',
    label: 'S2-07 旧版扁平工程迁移与运行',
    query: 'route=editor&autorun=1',
    flow: 'legacy',
    storage: {
      'codeverse:project': JSON.stringify({ state: { project: legacyProject, activeId: 'main.c' }, version: 1 }),
      'codeverse:guide-seen': '1',
      'codeverse:editor-guide-v1': 'done',
    },
  },
  {
    file: 's2-07-routes.png',
    label: 'S2-07 主要页面路由回归',
    query: 'route=home',
    flow: 'routes',
    storage: {
      'codeverse:guide-seen': '1',
      'codeverse:editor-guide-v1': 'done',
    },
  },
  {
    file: 's2-07-deep-algorithm.png',
    label: 'S2-07 算法深链与旧参数',
    query: 'route=algorithm&id=graph/adj-matrix&variant=mistake',
    flow: 'deepPage',
    storage: { 'codeverse:guide-seen': '1' },
  },
  {
    file: 's2-07-deep-problem.png',
    label: 'S2-07 题库深链与旧参数',
    query: 'route=problems&focus=eoj-1816',
    flow: 'deepPage',
    storage: { 'codeverse:guide-seen': '1' },
  },
  {
    file: 's2-07-corrupt-project.png',
    label: 'S2-07 损坏工程存储回退默认',
    query: 'route=editor&autorun=1',
    flow: 'corruptProject',
    storage: {
      'codeverse:project': JSON.stringify({ state: { project: { name: '坏工程' }, activeId: 'x' }, version: 2 }),
      'codeverse:guide-seen': '1',
      'codeverse:editor-guide-v1': 'done',
    },
  },
  {
    file: 's2-07-corrupt-binding.png',
    label: 'S2-07 损坏绑定配置可恢复',
    query: 'route=editor&autorun=1',
    flow: 'corruptBinding',
    storage: {
      'codeverse:project': JSON.stringify({
        state: {
          project: {
            name: 'S2-07 坏配置',
            language: 'c',
            entryId: 'main.c',
            files: [{ id: 'main.c', path: 'main.c', source: 'int a[3];\nint main(){ a[0] = 1; return 0; }' }],
            stdin: '',
          },
          activeId: 'main.c',
          workspaces: {
            c: {
              project: {
                name: 'S2-07 坏配置',
                language: 'c',
                entryId: 'main.c',
                files: [{ id: 'main.c', path: 'main.c', source: 'int a[3];\nint main(){ a[0] = 1; return 0; }' }],
                stdin: '',
              },
              activeId: 'main.c',
            },
          },
        },
        version: 2,
      }),
      'codeverse:binding:S2-07 坏配置:main.c': 'not-json{{{',
      'codeverse:guide-seen': '1',
      'codeverse:editor-guide-v1': 'done',
    },
  },
];

const RENDERER_SCRIPT = (caseName, config) => `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const config = ${JSON.stringify(config)};
const record = { case: ${JSON.stringify(caseName)}, flow: config.flow, operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 25000, interval = 150) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};
const clickExact = (text) => {
  const button = qa('button').find((item) => item.textContent.trim() === text);
  if (!button) return false;
  button.click();
  return true;
};
const chips = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
const heading = () => (q('h1') ?? q('h2'))?.textContent?.replace(/\\s+/g, ' ').trim() ?? '';
const navActive = () => qa('.navrail__item.is-active').map((item) => item.textContent.trim());
const storedProject = () => {
  try {
    return JSON.parse(localStorage.getItem('codeverse:project') ?? 'null');
  } catch {
    return null;
  }
};

const run = async () => {
  await wait(900);
  if (config.flow === 'deepPage') {
    await waitFor(() => document.body.innerText.length > 300, 20000);
    await wait(600);
    const runButton = qa('button').find((item) => ['运行', '用本题代码生成动画'].includes(item.textContent.trim()));
    const clicked = runButton ? (runButton.click(), true) : false;
    await waitFor(() => Boolean(q('.playerbar__counter')), 30000);
    await wait(800);
    record.deep = {
      heading: heading(),
      bodyLength: document.body.innerText.length,
      clicked,
      player: Boolean(q('.playerbar__counter')),
      counter: q('.playerbar__counter')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
    log('深链页面', record.deep);
    record.status =
      record.deep.heading !== '' && record.deep.bodyLength > 300 && (clicked || record.deep.player) && record.deep.player ? 'ok' : 'missing';
    return record;
  }

  if (config.flow === 'routes') {
    const labels = ['算法库', '编辑器', '题库', '知识点', '图谱', '手册', '设置', '关于', '总览'];
    const visits = [];
    for (const label of labels) {
      const clicked = clickExact(label);
      await wait(700);
      const editorLoaded = Boolean(q('.editor-filepane'));
      visits.push({
        label,
        clicked,
        heading: heading(),
        editorLoaded,
        active: navActive(),
        bodyLength: document.body.innerText.length,
      });
      log('导航到 ' + label, { heading: heading(), editorLoaded, active: navActive() });
    }
    record.visits = visits;
    record.status =
      visits.every((item) => item.clicked && item.bodyLength > 200 && (item.heading !== '' || item.editorLoaded)) &&
      visits.every((item) => item.active.includes(item.label))
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'corruptProject') {
    await waitFor(() => Boolean(q('.editor-filepane')) || qa('.editor-toolbar .chip').length > 0, 20000);
    await wait(800);
    const readStored = () => {
      try {
        return JSON.parse(localStorage.getItem('codeverse:project') ?? 'null')?.state?.project ?? null;
      } catch {
        return null;
      }
    };
    record.before = {
      filePane: q('.editor-filepane')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 120) ?? '',
      chips: qa('.editor-toolbar .chip').map((node) => node.textContent.trim()),
      storedName: readStored()?.name ?? '',
    };
    // 触发一次持久化写入：确认迁移后的默认工程会被写回，而不是一直保留坏值
    const addButton = qa('button').find((item) => item.getAttribute('title') === '新建文件');
    if (addButton) addButton.click();
    await wait(600);
    const stored = readStored();
    record.project = {
      filePane: record.before.filePane,
      chips: record.before.chips,
      storedName: stored?.name ?? '',
      storedFiles: Array.isArray(stored?.files) ? stored.files.length : 0,
      crash: Boolean(q('.error-boundary')),
    };
    log('损坏工程回退', record.project);
    record.status =
      record.project.filePane.includes('main.c') &&
      record.project.storedName === '单链表遍历' &&
      record.project.storedFiles >= 2 &&
      record.project.chips.some((item) => /步/.test(item))
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'corruptBinding') {
    await waitFor(() => qa('.editor-toolbar .chip').some((item) => /步/.test(item.textContent)), 25000);
    await wait(900);
    const form = q('.binding-form');
    if (form) form.open = true;
    await wait(400);
    record.binding = {
      hasForm: Boolean(form),
      summary: q('.binding-form > summary')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
      chips: qa('.editor-toolbar .chip').map((node) => node.textContent.trim()),
      error: q('.editor-console__errorline')?.textContent?.trim() ?? '',
    };
    log('损坏绑定配置', record.binding);
    record.status =
      record.binding.chips.some((item) => /步/.test(item)) &&
      !record.binding.error &&
      (!record.binding.hasForm || record.binding.summary.includes('未保存'))
        ? 'ok'
        : 'missing';
    return record;
  }

  if (config.flow === 'legacy') {
    await waitFor(() => qa('.editor-toolbar .chip').some((item) => /步/.test(item.textContent)), 30000);
    await wait(800);
    record.loaded = {
      chips: chips(),
      filePane: q('.editor-filepane')?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 120) ?? '',
      stored: storedProject(),
    };
    log('旧工程加载', { chips: record.loaded.chips, filePane: record.loaded.filePane });
    const rerun = clickExact('运行');
    await wait(1500);
    record.rerun = { clicked: rerun, chips: chips() };
    record.status =
      record.loaded.chips.some((item) => /已生成|已录制/.test(item)) &&
      record.loaded.filePane.includes('main.c') &&
      record.loaded.stored?.version === 2 &&
      Boolean(record.loaded.stored?.state?.workspaces?.c) &&
      record.rerun.clicked
        ? 'ok'
        : 'missing';
    return record;
  }

  record.status = 'missing';
  return record;
};

return run();
`;

const results = [];
let failures = 0;
for (const testCase of CASES) {
  const out = path.join(outDir, testCase.file);
  const recordPath = out.replace(/\.png$/i, '.json');
  fs.rmSync(out, { force: true });
  fs.rmSync(recordPath, { force: true });
  const payloadPath = path.join(workDir, `${testCase.file}.storage.json`);
  fs.writeFileSync(payloadPath, JSON.stringify({ storage: testCase.storage, query: testCase.query }, null, 2));
  const scriptPath = path.join(workDir, `${testCase.file}.script.js`);
  fs.writeFileSync(scriptPath, RENDERER_SCRIPT(`${testCase.label} · ${testCase.file}`, { flow: testCase.flow }));
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  console.log(`[s2-07] ${testCase.file}`);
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
    { cwd: root, stdio: 'inherit', env, timeout: 240000 },
  );
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[s2-07] 失败: ${testCase.file} (exit=${result.status})`);
    failures += 1;
    continue;
  }
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (!record || record.status !== 'ok') {
    console.error(`[s2-07] 未达到预期: ${testCase.file} (${JSON.stringify(record?.loaded ?? record?.visits ?? null)})`);
    failures += 1;
  }
  results.push({ file: testCase.file, record });
}

const summaryPath = path.join(outDir, 's2-07-shots-summary.json');
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    results.map((item) => ({
      file: item.file,
      flow: item.record.flow,
      status: item.record.status,
      operations: item.record.operations,
    })),
    null,
    2,
  ),
);
console.log(`[s2-07] 汇总: ${summaryPath}`);
if (failures > 0) {
  console.error(`[s2-07] ${failures} 张失败`);
  process.exit(1);
}
console.log(`[s2-07] 全部 ${results.length} 张完成 → docs/`);
