import { app, BrowserWindow, ipcMain, net, protocol, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEV_URL = process.env.VITE_DEV_SERVER_URL ?? '';
const isDev = DEV_URL.length > 0;
const isSmoke = process.argv.includes('--smoke');
const RENDERER_DIR = path.join(__dirname, '..', 'renderer');

if (!process.versions.electron) {
  console.error(
    '[codeverse] 当前进程不是 Electron 主进程（可能是 ELECTRON_RUN_AS_NODE=1 所致）。请清除该环境变量后重试。',
  );
  process.exit(1);
}

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self'",
].join('; ');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
]);

let mainWindow: BrowserWindow | null = null;

function resolveRendererFile(urlPath: string): string | null {
  const clean = decodeURIComponent(urlPath.split('?')[0] ?? '').replace(/^\/+/, '');
  const rel = clean === '' ? 'index.html' : clean;
  const file = path.normalize(path.join(RENDERER_DIR, rel));
  if (!file.startsWith(path.normalize(RENDERER_DIR))) return null;
  try {
    return fs.statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

async function registerAppProtocol(): Promise<void> {
  await protocol.handle('app', async (request) => {
    const url = new URL(request.url);
    const file = resolveRendererFile(url.pathname);
    if (!file) return new Response('Not Found', { status: 404 });
    const res = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(res.headers);
    headers.set('Content-Security-Policy', CSP);
    return new Response(res.body, { status: res.status, headers });
  });
}

function pythonRuntimePath(): string {
  if (app.isPackaged) return path.join(process.resourcesPath, 'python', 'python.exe');
  return path.join(__dirname, '..', '..', 'vendor', 'python', 'python.exe');
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1500,
    height: 940,
    minWidth: 1080,
    minHeight: 700,
    show: false,
    frame: false,
    backgroundColor: '#04060d',
    title: '星码 CodeVerse',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: true,
    },
  });

  const win = mainWindow;
  win.once('ready-to-show', () => win.show());

  const sendMaximizeState = () => {
    if (win.isDestroyed()) return;
    win.webContents.send('win:maximized-change', win.isMaximized());
  };
  win.on('maximize', sendMaximizeState);
  win.on('unmaximize', sendMaximizeState);
  win.on('enter-full-screen', sendMaximizeState);
  win.on('leave-full-screen', sendMaximizeState);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    const allowed = isDev ? url.startsWith(DEV_URL) : url.startsWith('app://');
    if (!allowed) {
      event.preventDefault();
      if (/^https:\/\//i.test(url)) void shell.openExternal(url);
    }
  });

  if (isDev) {
    void win.loadURL(DEV_URL);
    if (process.env.CV_DEVTOOLS === '1') win.webContents.openDevTools({ mode: 'detach' });
  } else {
    const queryArg = process.argv.find((a) => a.startsWith('--smoke-query='));
    const query = queryArg ? queryArg.slice('--smoke-query='.length) : '';
    void win.loadURL(`app://bundle/index.html${query ? `?${query}` : ''}`);
  }

  win.webContents.once('did-finish-load', () => {
    if (isSmoke) void captureSmoke(win);
  });

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });
}

async function captureSmoke(win: BrowserWindow): Promise<void> {
  const arg = process.argv.find((a) => a.startsWith('--smoke-out='));
  const out = arg
    ? arg.slice('--smoke-out='.length)
    : path.join(__dirname, '..', '..', 'docs', 'screenshots', '00-home.png');
  await new Promise((resolve) => setTimeout(resolve, 1600));
  const image = await win.webContents.capturePage();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, image.toPNG());
  console.log(`[smoke] 截图已保存: ${out}`);
  app.quit();
}

function wireIpc(): void {
  ipcMain.on('win:minimize', () => mainWindow?.minimize());
  ipcMain.on('win:maximize-toggle', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.on('win:close', () => mainWindow?.close());
  ipcMain.handle('win:is-maximized', () => mainWindow?.isMaximized() ?? false);

  ipcMain.handle('shell:open-external', async (_event, url: unknown) => {
    if (typeof url !== 'string' || !/^https:\/\//i.test(url)) {
      throw new Error('仅允许打开 https 链接');
    }
    await shell.openExternal(url);
  });

  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    pythonReady: fs.existsSync(pythonRuntimePath()),
    packaged: app.isPackaged,
  }));
}

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId('cn.starcode.codeverse');
    await registerAppProtocol();
    wireIpc();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
