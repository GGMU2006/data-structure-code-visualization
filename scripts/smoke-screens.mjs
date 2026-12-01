import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electronBinary = require('electron');
const outDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

/** 截图清单：query 通过 ?route=… 深链，文件名按序号排列 */
const SHOTS = [
  { file: '00-home.png', query: '' },
  { file: '01-catalog.png', query: 'route=catalog' },
  { file: '02-editor.png', query: 'route=editor' },
  { file: '03-problems.png', query: 'route=problems' },
  { file: '04-handbook.png', query: 'route=handbook&slug=linear' },
  { file: '05-settings.png', query: 'route=settings' },
  { file: '06-about.png', query: 'route=about' },
  { file: '07-playground.png', query: 'route=playground' },
];

let failed = 0;
for (const shot of SHOTS) {
  const out = path.join(outDir, shot.file);
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const args = ['.', '--smoke', `--smoke-out=${out}`];
  if (shot.query) args.push(`--smoke-query=${shot.query}`);
  console.log(`[smoke] ${shot.file}${shot.query ? ` (${shot.query})` : ''}`);
  const result = spawnSync(electronBinary, args, { cwd: root, stdio: 'inherit', env, timeout: 60000 });
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[smoke] 失败: ${shot.file} (exit=${result.status})`);
    failed += 1;
  }
}

if (failed > 0) {
  console.error(`[smoke] ${failed} 张截图失败`);
  process.exit(1);
}
console.log(`[smoke] 全部 ${SHOTS.length} 张截图完成 → docs/screenshots`);
