import { createRequire } from 'node:module';
import { makeRunDirs } from './_evidenceTmp.mjs';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);

const label = process.env.CODEVERSE_TEST_LABEL?.trim() || '1.1.01-test';
const profile = process.env.CODEVERSE_USER_DATA_DIR?.trim() || makeRunDirs('test-preview').profileDir;
fs.mkdirSync(profile, { recursive: true });

console.log(`[test-preview] 构建 ${label} ...`);
const build = spawnSync(process.execPath, [path.join(root, 'scripts', 'build.mjs')], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '' },
});
if (build.status !== 0) {
  console.error('[test-preview] 构建失败');
  process.exit(build.status ?? 1);
}

const electronBinary = require('electron');
const env = {
  ...process.env,
  CODEVERSE_TEST_LABEL: label,
  CODEVERSE_USER_DATA_DIR: profile,
  NODE_ENV: 'production',
};
delete env.ELECTRON_RUN_AS_NODE;

console.log(`[test-preview] 启动 ${label}（轻量无安装版，配置目录：${profile}）`);
const electronArgs = ['.'];
const debugPort = process.env.CODEVERSE_TEST_DEBUG_PORT?.trim();
if (debugPort) electronArgs.push(`--remote-debugging-port=${debugPort}`);
const child = spawn(electronBinary, electronArgs, {
  cwd: root,
  stdio: 'inherit',
  env,
});
child.on('exit', (code) => {
  process.exit(code ?? 0);
});
