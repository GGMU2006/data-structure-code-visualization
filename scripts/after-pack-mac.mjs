/**
 * electron-builder afterPack：给 macOS 包补 ad-hoc 签名。
 *
 * 背景：electron-builder.yml 里 `mac.identity: null` 会让 electron-builder 整个跳过签名
 * （app-builder-lib 的 MacTargetHelper.handleNullIdentity() 只打一行 "skipped macOS code signing"
 * 就 return false），产出的 .app 连 Contents/_CodeSignature 都没有。测试者从浏览器下载后，
 * Chrome 会打上 com.apple.quarantine，Gatekeeper 校验发现没有签名，直接报
 * 「已损坏，无法打开。你应该将它移到废纸篓」——macOS 15/26 的「已损坏」没有「仍要打开」入口，
 * 所以测试者只能进终端 xattr/codesign，很不友好。
 *
 * 这里在打包完成后就地自签，让包至少是自洽的 ad-hoc 签名：测试者右键→打开即可，不再报"损坏"。
 * 真要零弹窗，得配 Developer ID + 公证（CSC_LINK / CSC_NAME）；脚本检测到正式证书会自动跳过，
 * 不会覆盖真实签名。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MACHO_MAGIC = new Set([
  0xfeedface, // MH_MAGIC
  0xfeedfacf, // MH_MAGIC_64
  0xcefaedfe, // MH_CIGAM
  0xcffaedfe, // MH_CIGAM_64
  0xcafebabe, // FAT_MAGIC
  0xbebafeca, // FAT_CIGAM
]);

/** 读文件头判断是否为 Mach-O（可执行文件 / dylib / bundle）。 */
function isMachO(file) {
  let fd;
  const head = Buffer.alloc(4);
  try {
    fd = fs.openSync(file, 'r');
    if (fs.readSync(fd, head, 0, 4, 0) < 4) return false;
    return MACHO_MAGIC.has(head.readUInt32BE(0));
  } catch {
    return false;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

/** 递归收集目录里的散装 Mach-O（跳过符号链接）。 */
function collectMachO(dir, found = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) collectMachO(full, found);
    else if (entry.isFile() && isMachO(full)) found.push(full);
  }
  return found;
}

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: 'inherit' });
}

/** @param {import('app-builder-lib').AfterPackContext} context */
export default async function afterPackMac(context) {
  if (context.electronPlatformName !== 'darwin') return;

  const hasRealIdentity = Boolean(process.env.CSC_LINK || process.env.CSC_NAME);
  if (hasRealIdentity) {
    console.log('[after-pack-mac] 检测到正式签名证书，跳过 ad-hoc 签名');
    return;
  }

  const appPath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  if (!fs.existsSync(appPath)) {
    console.warn(`[after-pack-mac] 没找到 ${appPath}，跳过`);
    return;
  }

  // 解压出来的 python / tarball 可能带 xattr，codesign 会报 "resource fork, Finder information, or similar detritus"，先清掉
  run('xattr', ['-cr', appPath]);

  // 散装 Mach-O（内嵌 CPython 的 bin/、lib/libpython3*.dylib、lib-dynload/*.so）不属于嵌套 bundle，
  // `codesign --deep` 不保证覆盖；arm64 上未签名的 dylib 加载会被内核拒绝，所以逐个先签。
  const loose = collectMachO(path.join(appPath, 'Contents', 'Resources'));
  for (const file of loose) {
    run('codesign', ['--force', '--sign', '-', file]);
  }
  console.log(`[after-pack-mac] 已签名 Resources 内散装 Mach-O：${loose.length} 个`);

  // 再签整个 bundle（主可执行文件 / Frameworks / Helper.app 一把收口）
  run('codesign', ['--force', '--deep', '--sign', '-', appPath]);

  try {
    run('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath]);
    console.log('[after-pack-mac] codesign 校验通过');
  } catch {
    console.warn('[after-pack-mac] codesign 校验有告警，见上方输出（不影响 ad-hoc 分发）');
  }

  console.log(`[after-pack-mac] ad-hoc 签名完成：${appPath}`);
}
