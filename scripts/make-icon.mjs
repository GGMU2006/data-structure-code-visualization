/**
 * 生成应用图标：用 Electron 渲染 SVG → PNG → ICO。
 * 运行方式：electron scripts/make-icon.mjs（见 package.json 的 icon 脚本）
 */

import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const resources = path.join(root, 'resources');
fs.mkdirSync(resources, { recursive: true });

const SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="72%">
      <stop offset="0%" stop-color="#0d2038"/>
      <stop offset="55%" stop-color="#060d1c"/>
      <stop offset="100%" stop-color="#03050b"/>
    </radialGradient>
    <linearGradient id="neon" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="55%" stop-color="#7dd3fc"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="1024" height="1024" rx="224" fill="url(#bg)"/>
  <rect x="44" y="44" width="936" height="936" rx="186" fill="none" stroke="#22d3ee" stroke-opacity="0.22" stroke-width="4"/>
  <path d="M512 138 L846 330 L846 694 L512 886 L178 694 L178 330 Z"
        fill="none" stroke="url(#neon)" stroke-width="30" stroke-linejoin="round" filter="url(#glow)" opacity="0.95"/>
  <path d="M512 336 L566 458 L688 512 L566 566 L512 688 L458 566 L336 512 L458 458 Z"
        fill="url(#neon)" filter="url(#glow)"/>
  <path d="M372 420 L300 512 L372 604" fill="none" stroke="#e6f1ff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
  <path d="M652 420 L724 512 L652 604" fill="none" stroke="#e6f1ff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
</svg>`;

const html = `<!doctype html><html><head><meta charset="utf-8"/>
<style>html,body{margin:0;padding:0;background:#04060d;overflow:hidden}svg{display:block;width:1024px;height:1024px}</style>
</head><body>${SVG}</body></html>`;

/** 写一个内嵌 PNG 的多尺寸 ICO（无需第三方依赖）。 */
function buildIco(pngBuffers) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  const entries = [];
  const blobs = [];
  let offset = 6 + 16 * count;
  for (const png of pngBuffers) {
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    const entry = Buffer.alloc(16);
    entry.writeUInt8(width >= 256 ? 0 : width, 0);
    entry.writeUInt8(height >= 256 ? 0 : height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    blobs.push(png);
    offset += png.length;
  }
  return Buffer.concat([header, ...entries, ...blobs]);
}

async function main() {
  await app.whenReady();
  const win = new BrowserWindow({
    width: 1024,
    height: 1024,
    show: false,
    frame: false,
    transparent: false,
    backgroundColor: '#04060d',
    webPreferences: { offscreen: false, sandbox: true },
  });
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  win.setContentSize(1024, 1024);
  await new Promise((resolve) => setTimeout(resolve, 700));
  const image = await win.webContents.capturePage();
  const png = image.toPNG();
  const pngPath = path.join(resources, 'icon.png');
  fs.writeFileSync(pngPath, png);

  const sizes = [256, 128, 64, 48, 32, 16];
  const buffers = sizes.map((size) => image.resize({ width: size, height: size, quality: 'best' }).toPNG());
  fs.writeFileSync(path.join(resources, 'icon.ico'), buildIco(buffers));
  console.log(`[icon] 已生成 ${pngPath}（${(png.length / 1024).toFixed(1)} KB）与 resources/icon.ico（${sizes.join('/')}）`);
  app.quit();
}

main().catch((error) => {
  console.error('[icon] 生成失败:', error);
  app.exit(1);
});
