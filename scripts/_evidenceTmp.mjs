/**
 * 证据脚本的临时目录（默认放 F:，不占 C:）。
 *
 * 背景：C: 长期紧张（400GB 盘常见只剩 20-30GB），而每个 Electron 证据实例的
 * `--user-data-dir` 约 8MB、中断时还会残留。这里统一把 workDir/profileDir
 * 放到仓库同级的 `_codeverse-evidence-tmp/`（F: 盘），并在进程退出时删除。
 *
 * 可用 CV_EVIDENCE_TMP 覆盖根目录；不建议指回 %TEMP%（C:）。
 */
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const baseDir = process.env.CV_EVIDENCE_TMP ?? path.join(repoRoot, '..', '_codeverse-evidence-tmp');

/** 本进程创建过、退出时要清理的目录 */
const created = new Set();
let cleanupRegistered = false;

function registerCleanup() {
  if (cleanupRegistered) return;
  cleanupRegistered = true;
  process.on('exit', () => {
    if (process.env.CV_KEEP_TMP === '1') return;
    for (const dir of created) {
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
      } catch {
        // 被 Electron 子进程短暂占用时留到下次清理，不影响证据结果
      }
    }
  });
}

export function makeRunDirs(tag) {
  fs.mkdirSync(baseDir, { recursive: true });
  const workDir = fs.mkdtempSync(path.join(baseDir, `cv-${tag}-`));
  const profileDir = path.join(baseDir, `profile-${tag}-${process.pid}`);
  fs.mkdirSync(profileDir, { recursive: true });
  created.add(workDir);
  created.add(profileDir);
  registerCleanup();
  return { workDir, profileDir, baseDir };
}
