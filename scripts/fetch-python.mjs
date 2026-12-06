/**
 * 下载并校验 CPython 运行时（Windows embeddable 包）。
 *
 * 用法：
 *   node scripts/fetch-python.mjs [目标目录]
 *   （默认目标是仓库根目录下的 vendor/python，已被 .gitignore 忽略）
 *
 * 行为：
 * 1. 若目标目录里已有可运行的 python.exe，直接打印版本并退出（幂等）；
 * 2. 否则从 python.org 下载 3.12.10 embeddable zip 到临时目录；
 * 3. 校验 SHA256（首次下载后把官方包哈希钉在 EXPECTED_SHA256，防止被替换）；
 * 4. 用系统 tar 解压，失败时回退 PowerShell Expand-Archive；
 * 5. 校验 python.exe 可运行，并打印版本号；
 * 6. 清理下载的 zip。
 *
 * 说明：embeddable 包是官方发布的免安装发行版，自带标准库 zip，
 * 可以 `python.exe -X utf8 -u tracer.py` 直接运行，不需要安装、不写注册表。
 */

import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 官方 embeddable 包地址（版本必须与运行时能力约定一致） */
const ZIP_URL = 'https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip';
const ZIP_NAME = 'python-3.12.10-embed-amd64.zip';
/** 官方发布包的 SHA256，首次下载后固定，后续每次下载都校验 */
const EXPECTED_SHA256 = '4ACBED6DD1C744B0376E3B1CF57CE906F9DC9E95E68824584C8099A63025A3C3';
/** 包体大小（字节），作为哈希之外的第二道校验 */
const EXPECTED_SIZE = 11133606;
/** 期望的 Python 版本前缀，用于快速自检 */
const EXPECTED_VERSION_PREFIX = '3.12.';

function log(message) {
  console.log(`[fetch-python] ${message}`);
}

function fail(message) {
  // 抛异常而不是直接退出，保证调用栈上的 finally 能清理临时文件
  throw new Error(message);
}

/** 同步执行 python.exe，返回 { ok, stdout, stderr } */
function runPython(python, args, options = {}) {
  const result = spawnSync(python, args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30000,
    ...options,
  });
  return {
    ok: result.status === 0 && !result.error,
    status: result.status,
    stdout: (result.stdout ?? '').trim(),
    stderr: (result.stderr ?? '').trim(),
    error: result.error,
  };
}

/** 判断目标目录里是否已有可用的运行时 */
function probeRuntime(pythonPath) {
  if (!fs.existsSync(pythonPath)) return null;
  const smoke = runPython(pythonPath, ['-c', 'import sys; print(sys.version.split()[0]); print(1)']);
  if (!smoke.ok) return null;
  const [version, ...rest] = smoke.stdout.split(/\r?\n/);
  if (rest[0] !== '1') return null;
  return { version };
}

/**
 * 下载文件并计算 SHA256。
 * python.org 对 ftp 路径可能返回 302，需要手动跟随重定向。
 */
function download(url, target, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const request = https.get(
      url,
      {
        headers: {
          'User-Agent': 'codeverse-fetch-python/1.0',
          Accept: 'application/zip,application/octet-stream,*/*',
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        if (status >= 300 && status < 400 && response.headers.location) {
          response.resume();
          if (redirectsLeft <= 0) {
            reject(new Error(`重定向次数过多：${url}`));
            return;
          }
          const next = new URL(response.headers.location, url).toString();
          log(`跟随重定向 -> ${next}`);
          download(next, target, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        if (status !== 200) {
          response.resume();
          reject(new Error(`HTTP ${status}：${url}`));
          return;
        }
        const total = Number(response.headers['content-length'] ?? 0);
        const hash = crypto.createHash('sha256');
        const out = fs.createWriteStream(target);
        let received = 0;
        let lastTick = Date.now();
        response.on('data', (chunk) => {
          hash.update(chunk);
          received += chunk.length;
          if (Date.now() - lastTick > 1000) {
            lastTick = Date.now();
            const pct = total > 0 ? ` (${((received / total) * 100).toFixed(0)}%)` : '';
            log(`已下载 ${(received / 1024 / 1024).toFixed(1)} MB${pct}`);
          }
        });
        response.on('error', reject);
        out.on('error', reject);
        out.on('finish', () => {
          out.close(() => {
            resolve({ size: received, sha256: hash.digest('hex').toUpperCase() });
          });
        });
        response.pipe(out);
      },
    );
    request.on('error', reject);
    request.setTimeout(120000, () => {
      request.destroy(new Error('下载超时（120s）'));
    });
  });
}

/** 用系统 tar 解压；失败则回退 PowerShell Expand-Archive */
function extractZip(zipPath, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  const tar = spawnSync('tar', ['-xf', zipPath, '-C', targetDir], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 120000,
  });
  if (tar.status === 0 && !tar.error) {
    log('已用 tar 解压');
    return;
  }
  log(`tar 解压失败（${tar.error?.message ?? `退出码 ${tar.status}`}），改用 PowerShell Expand-Archive`);
  const powershell = fs.existsSync('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe')
    ? 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'
    : 'powershell.exe';
  const quoted = (value) => `'${value.replace(/'/g, "''")}'`;
  const expand = spawnSync(
    powershell,
    [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-Command',
      `Expand-Archive -LiteralPath ${quoted(zipPath)} -DestinationPath ${quoted(targetDir)} -Force`,
    ],
    { encoding: 'utf8', windowsHide: true, timeout: 300000 },
  );
  if (expand.status !== 0 || expand.error) {
    fail(`解压失败：${expand.stderr || expand.error?.message || `退出码 ${expand.status}`}`);
  }
  log('已用 PowerShell Expand-Archive 解压');
}

async function main() {
  const baseDir = path.resolve(process.argv[2] ?? path.join(ROOT, 'vendor', 'python'));
  const pythonPath = path.join(baseDir, 'python.exe');
  log(`目标目录：${baseDir}`);

  const existing = probeRuntime(pythonPath);
  if (existing) {
    log(`运行时已存在，跳过下载（Python ${existing.version}）`);
    log(`python.exe：${pythonPath}`);
    return;
  }

  fs.mkdirSync(baseDir, { recursive: true });
  const zipPath = path.join(path.resolve(import.meta.dirname, '..', '..', '_codeverse-deps'), `${ZIP_NAME}.${process.pid}.download`);
fs.mkdirSync(path.dirname(zipPath), { recursive: true });
  try {
    log(`下载 ${ZIP_URL}`);
    const { size, sha256 } = await download(ZIP_URL, zipPath);
    log(`下载完成：${(size / 1024 / 1024).toFixed(2)} MB，SHA256=${sha256}`);

    if (size !== EXPECTED_SIZE) {
      fail(`包体大小不符：期望 ${EXPECTED_SIZE}，实际 ${size}`);
    }
    if (sha256 !== EXPECTED_SHA256) {
      fail(`SHA256 校验失败：期望 ${EXPECTED_SHA256}，实际 ${sha256}（请检查网络代理或官方包是否更新）`);
    }
    log('SHA256 校验通过');

    extractZip(zipPath, baseDir);
  } finally {
    if (fs.existsSync(zipPath)) fs.rmSync(zipPath, { force: true });
  }

  if (!fs.existsSync(pythonPath)) fail(`解压后未找到 ${pythonPath}`);

  const smoke = runPython(pythonPath, ['-c', 'print(1)']);
  if (!smoke.ok) fail(`python.exe 无法运行：${smoke.stderr || smoke.error?.message || '未知错误'}`);
  if (smoke.stdout !== '1') fail(`python.exe 自检输出异常：${smoke.stdout}`);

  const versionRun = runPython(pythonPath, ['-c', 'import sys; print(sys.version)']);
  if (!versionRun.ok) fail(`无法读取 Python 版本：${versionRun.stderr}`);
  const version = versionRun.stdout.split(/\r?\n/)[0] ?? '';
  if (!version.startsWith(EXPECTED_VERSION_PREFIX)) {
    fail(`Python 版本不符：期望 ${EXPECTED_VERSION_PREFIX}x，实际 ${version}`);
  }
  log(`Python ${version}`);
  log(`python.exe：${pythonPath}`);
  log('完成');
}

main().catch((error) => {
  console.error(`[fetch-python] 失败：${error?.message ?? String(error)}`);
  process.exit(1);
});
