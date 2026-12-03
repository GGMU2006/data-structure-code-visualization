/**
 * 下载 macOS 用的可重定位 CPython（python-build-standalone install_only）。
 * 只在 macOS 构建机运行；会重建 vendor/python，避免把 Windows embeddable 混进 Mac 包。
 *
 * 用法：node scripts/fetch-python-macos.mjs [arm64|x64] [目标目录]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const arch = (process.argv[2] ?? process.arch) === 'arm64' ? 'arm64' : 'x64';
const target = path.resolve(process.argv[3] ?? path.join(ROOT, 'vendor', 'python'));
const release = '20261201';
const version = '3.12.16';
const assetArch = arch === 'arm64' ? 'aarch64' : 'x86_64';
const fileName = `cpython-${version}+${release}-${assetArch}-apple-darwin-install_only.tar.gz`;
const url = `https://github.com/astral-sh/python-build-standalone/releases/download/${release}/${encodeURIComponent(fileName)}`;
const expectedSha256 =
  arch === 'arm64'
    ? '0e261d16dc690890b864c7e4895dd353b2b90d53177822ad3c16c5949e1417c2'
    : '5f511089f588c511ed3c26bbbc1de5047dcbead229d2a715160f4dd159c0180e';

function log(message) {
  console.log(`[fetch-python-macos] ${message}`);
}

async function main() {
  if (process.platform !== 'darwin') {
    throw new Error('这个脚本只用于 macOS 构建机；Windows 请用 pnpm fetch:python');
  }
  log(`arch=${arch} target=${target}`);
  const tmp = path.join(ROOT, 'vendor', `.python-${arch}.download`);
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) throw new Error(`下载失败 HTTP ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  if (sha !== expectedSha256) throw new Error(`SHA256 不符：expected ${expectedSha256}, got ${sha}`);
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, bytes);
  log(`下载并校验完成：${(bytes.length / 1024 / 1024).toFixed(1)} MB`);

  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  const extract = spawnSync('tar', ['-xzf', tmp, '-C', target, '--strip-components=1'], {
    encoding: 'utf8',
    timeout: 180000,
  });
  fs.rmSync(tmp, { force: true });
  if (extract.status !== 0) throw new Error(`解压失败：${extract.stderr || extract.error?.message || extract.status}`);

  const python = path.join(target, 'bin', 'python3');
  if (!fs.existsSync(python)) throw new Error(`解压后缺少 ${python}`);
  fs.chmodSync(python, 0o755);
  const smoke = spawnSync(python, ['-c', 'import sys; print(sys.version.split()[0])'], {
    encoding: 'utf8',
    timeout: 30000,
  });
  if (smoke.status !== 0) throw new Error(`python3 自检失败：${smoke.stderr || smoke.error?.message || smoke.status}`);
  log(`完成：Python ${smoke.stdout.trim()} -> ${python}`);
}

main().catch((error) => {
  console.error(`[fetch-python-macos] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
