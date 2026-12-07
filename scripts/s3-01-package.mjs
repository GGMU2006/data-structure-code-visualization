/**
 * S3-01 目标包身份证据：真实安装产物（NSIS）+ 便携包。
 *
 * 覆盖：
 * - 记录提交/工作区/构建产物 SHA256/版本/OS/架构；
 * - NSIS 静默安装到隔离目录 → 启动安装版（Settings 版本页 + 旧数据迁移 + 重启恢复）；
 * - 便携包启动；
 * - 静默卸载并检查残留。
 */

import { spawnSync } from 'node:child_process';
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
fs.mkdirSync(outDir, { recursive: true });

const installDir = path.join(workDir, 'installed');
const exeName = '星码 CodeVerse.exe';
const installedExe = path.join(installDir, exeName);
const uninstaller = path.join(installDir, 'Uninstall 星码 CodeVerse.exe');

const sha256 = (file) => {
  const result = spawnSync('certutil', ['-hashfile', file, 'SHA256'], { encoding: 'utf8', windowsHide: true });
  const match = (result.stdout ?? '').match(/[0-9a-f]{64}/i);
  return match ? match[0].toLowerCase() : '';
};

const runSmoke = (exe, label, run) => {
  const out = path.join(outDir, `${label}.png`);
  const recordPath = out.replace(/\.png$/i, '.json');
  const payloadPath = path.join(workDir, `${label}.storage.json`);
  const scriptPath = path.join(workDir, `${label}.script.js`);
  fs.writeFileSync(payloadPath, JSON.stringify(run.payload, null, 2));
  fs.writeFileSync(scriptPath, run.script);
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    CODEVERSE_SMOKE: '1',
    CODEVERSE_SMOKE_OUT: out,
    CODEVERSE_SMOKE_WAIT: '2600',
    CODEVERSE_SMOKE_QUERY: run.query,
    CODEVERSE_SMOKE_PROJECT: payloadPath,
    CODEVERSE_SMOKE_SCRIPT: scriptPath,
    CODEVERSE_USER_DATA_DIR: run.profile,
  };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(exe, [], { cwd: path.dirname(exe), stdio: 'pipe', env, timeout: 180000 });
  const logs = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  console.log(`[s3-01] ${label}: exit=${result.status} record=${record?.status ?? 'null'} shot=${fs.existsSync(out)}`);
  return { label, out, record, exit: result.status, logs: logs.slice(-2000) };
};

const baseScript = `
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector) => document.querySelector(selector);
const qa = (selector) => Array.from(document.querySelectorAll(selector));
const record = { operations: [] };
const log = (text, extra) => record.operations.push(extra === undefined ? text : { op: text, ...extra });
const waitFor = async (predicate, timeout = 25000, interval = 150) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await wait(interval);
  }
  return false;
};
const bodyText = () => document.body.innerText.replace(/\\s+/g, ' ').trim();
const stored = () => { try { return JSON.parse(localStorage.getItem('codeverse:project') ?? 'null'); } catch { return null; } };
const chips = () => qa('.editor-toolbar .chip').map((node) => node.textContent.trim());
`;

const versionScript = `${baseScript}
const run = async () => {
  await waitFor(() => bodyText().length > 200, 20000);
  await wait(800);
  record.info = {
    body: bodyText().slice(0, 400),
    hasVersion: /1\\.4\\.0/.test(bodyText()),
    title: document.title,
  };
  log('启动后的版本信息', record.info);
  record.status = record.info.hasVersion ? 'ok' : 'missing';
  return record;
};
return run();
`;

const legacyProject = {
  name: '旧工程 2025',
  language: 'c',
  entryId: 'main.c',
  files: [{ id: 'main.c', path: 'main.c', source: '#include <stdio.h>\nint main(){ printf("legacy-k"); return 0; }' }],
  stdin: '7 8',
};

const legacyScript = `${baseScript}
const run = async () => {
  await waitFor(() => qa('.editor-toolbar .chip').some((item) => /步/.test(item.textContent)), 30000);
  await wait(900);
  const before = { chips: chips(), stored: stored(), filePane: (q('.editor-filepane')?.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 100) };
  log('旧数据加载', before);
  const addButton = qa('button').find((item) => item.getAttribute('title') === '新建文件');
  if (addButton) addButton.click();
  await wait(600);
  const after = stored();
  record.legacy = {
    chips: before.chips,
    filePane: before.filePane,
    versionBefore: before.stored?.version ?? null,
    nameAfter: after?.state?.project?.name ?? '',
    filesAfter: Array.isArray(after?.state?.project?.files) ? after.state.project.files.length : 0,
    workspaces: Boolean(after?.state?.workspaces?.c),
    stdin: after?.state?.project?.stdin ?? '',
  };
  log('迁移后', record.legacy);
  record.status =
    record.legacy.chips.some((item) => /步/.test(item)) &&
    (record.legacy.versionBefore === 1 || record.legacy.versionBefore === 2) &&
    record.legacy.nameAfter === ${JSON.stringify(legacyProject.name)} &&
    record.legacy.filesAfter >= 2 &&
    record.legacy.workspaces
      ? 'ok'
      : 'missing';
  return record;
};
return run();
`;

const restartScript = `${baseScript}
const run = async () => {
  await waitFor(() => bodyText().length > 200, 20000);
  await wait(900);
  const data = stored();
  record.restart = {
    name: data?.state?.project?.name ?? '',
    files: Array.isArray(data?.state?.project?.files) ? data.state.project.files.length : 0,
    stdin: data?.state?.project?.stdin ?? '',
    version: data?.version ?? null,
  };
  log('重启后的持久化数据', record.restart);
  record.status = record.restart.name === ${JSON.stringify(legacyProject.name)} && record.restart.files >= 2 ? 'ok' : 'missing';
  return record;
};
return run();
`;

const results = {};
const info = {
  commit: spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim(),
  dirty: Boolean(spawnSync('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root, encoding: 'utf8' }).stdout.trim()),
  node: process.version,
  electron: require('electron/package.json').version,
  builder: require('electron-builder/package.json').version,
  os: spawnSync('cmd', ['/c', 'ver'], { encoding: 'utf8' }).stdout.trim(),
  arch: process.arch,
  appVersion: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
  setup: { file: setup, sha256: sha256(setup), bytes: fs.statSync(setup).size },
  portable: { file: portable, sha256: sha256(portable), bytes: fs.statSync(portable).size },
  installDir,
};
console.log('[s3-01] 产物身份', JSON.stringify(info, null, 2));

// 1. 静默安装
fs.rmSync(installDir, { recursive: true, force: true });
const install = spawnSync(setup, ['/S', `/D=${installDir}`], { windowsHide: true, timeout: 180000 });
info.installExit = install.status;
await new Promise((resolve) => setTimeout(resolve, 3000));
info.installed = fs.existsSync(installedExe);
console.log(`[s3-01] 安装 exit=${install.status} installed=${info.installed}`);

if (!info.installed) {
  fs.writeFileSync(path.join(outDir, 'install.json'), JSON.stringify({ info, results }, null, 2));
  console.error('[s3-01] 安装失败，无法继续');
  process.exit(1);
}

// 2. 安装版启动：Settings 版本页
results.installedVersion = runSmoke(installedExe, 's3-01-installed-version', {
  profile: profileDir,
  query: 'route=settings',
  payload: { storage: { 'codeverse:guide-seen': '1' }, query: 'route=settings' },
  script: versionScript,
});

// 3. 安装版：旧数据迁移（v1 → v2）
const legacyProfile = path.join(workDir, 'profile-legacy');
results.legacy = runSmoke(installedExe, 's3-01-installed-legacy', {
  profile: legacyProfile,
  query: 'route=editor&autorun=1',
  payload: {
    storage: {
      'codeverse:project': JSON.stringify({ state: { project: legacyProject, activeId: 'main.c' }, version: 1 }),
      'codeverse:guide-seen': '1',
      'codeverse:editor-guide-v1': 'done',
    },
    query: 'route=editor&autorun=1',
  },
  script: legacyScript,
});

// 4. 安装版：重启恢复
results.restart = runSmoke(installedExe, 's3-01-installed-restart', {
  profile: legacyProfile,
  query: 'route=editor',
  payload: { storage: { 'codeverse:guide-seen': '1' }, query: 'route=editor' },
  script: restartScript,
});

// 5. 便携包启动
results.portable = runSmoke(portable, 's3-01-portable-home', {
  profile: path.join(workDir, 'profile-portable'),
  query: 'route=home',
  payload: { storage: { 'codeverse:guide-seen': '1' }, query: 'route=home' },
  script: versionScript,
});

// 6. 静默卸载 + 残留
const uninstall = spawnSync(uninstaller, ['/S'], { windowsHide: true, timeout: 180000 });
// 卸载是异步的：轮询等待 exe 消失（最多 30s），再记录残留
let uninstallWait = 0;
while (uninstallWait < 30000 && fs.existsSync(installedExe)) {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  uninstallWait += 1000;
}
await new Promise((resolve) => setTimeout(resolve, 3000));
const residual = fs.existsSync(installDir) ? fs.readdirSync(installDir).slice(0, 20) : [];
const uninstallInfo = { exit: uninstall.status, waitMs: uninstallWait, residual, dirExists: fs.existsSync(installDir), exeExists: fs.existsSync(installedExe) };

fs.writeFileSync(
  path.join(outDir, 'install.json'),
  JSON.stringify(
    {
      info,
      uninstall: uninstallInfo,
      results: Object.fromEntries(Object.entries(results).map(([key, value]) => [key, { status: value.record?.status, exit: value.exit }])),
    },
    null,
    2,
  ),
);

const lines = [
  `${info.setup.sha256}  ${path.basename(setup)}`,
  `${info.portable.sha256}  ${path.basename(portable)}`,
];
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-1.4.0.txt'), `${lines.join('\n')}\n`);

const ok =
  results.installedVersion.record?.status === 'ok' &&
  results.legacy.record?.status === 'ok' &&
  results.restart.record?.status === 'ok' &&
  results.portable.record?.status === 'ok' &&
  uninstallInfo.exit === 0;
console.log(`[s3-01] ${ok ? '全部通过' : '存在未通过项'}（残留 ${residual.length}）`);
if (!ok) { console.error('[s3-01] first logs:', results.installedVersion.logs); process.exit(1); }
