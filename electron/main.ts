import { app, BrowserWindow, ipcMain, net, protocol, shell, utilityProcess } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { EngineRequest } from '../shared/engine';
import type { CompileRequest, CompileResult } from '../shared/compile';
import type { LintRequest, LintResult } from '../shared/lint';
import type { Trace } from '../shared/trace';
import { lintC } from '../engine/cinterp/index';
import { cancelCompile, compileCpp, cppCompilerAvailable } from './cpp-compiler';

const DEV_URL = process.env.VITE_DEV_SERVER_URL ?? '';
const isDev = DEV_URL.length > 0;
/** smoke 参数：命令行 --name=value 或环境变量（安装包无法透传 -- 开关，用 env 等价）。 */
const smokeArg = (flag: string, envKey: string): string => {
  const prefix = `--${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : process.env[envKey] ?? '';
};
declare const __CODEVERSE_EVIDENCE__: boolean;
declare const __CODEVERSE_SMOKE_TOKEN__: string;
const isSmoke = __CODEVERSE_EVIDENCE__ && __CODEVERSE_SMOKE_TOKEN__ === 'evidence' && (process.argv.includes('--smoke') || process.env.CODEVERSE_SMOKE === '1');
// 供 smoke-only 测试钩子判断（例如 CODEVERSE_FORCE_NO_CXX），产品默认不设置
if (isSmoke) process.env.CODEVERSE_SMOKE = '1';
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
  const base = app.isPackaged
    ? path.join(process.resourcesPath, 'python')
    : path.join(__dirname, '..', '..', 'vendor', 'python');
  return process.platform === 'win32' ? path.join(base, 'python.exe') : path.join(base, 'bin', 'python3');
}

interface EnginePending {
  resolve: (trace: Trace) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

const enginePending = new Map<string, EnginePending>();
let engineHost: Electron.UtilityProcess | null = null;
let pythonEngineReady = false;

function settleEngine(reqId: string, action: (pending: EnginePending) => void): void {
  const entry = enginePending.get(reqId);
  if (!entry) return;
  enginePending.delete(reqId);
  clearTimeout(entry.timer);
  action(entry);
}

function rejectAllEngine(message: string): void {
  for (const [, entry] of enginePending) {
    clearTimeout(entry.timer);
    entry.reject(new Error(message));
  }
  enginePending.clear();
}

function ensureEngineHost(): Electron.UtilityProcess {
  if (engineHost) return engineHost;
  const script = path.join(__dirname, 'engine-host.cjs');
  let host: Electron.UtilityProcess;
  try {
    host = utilityProcess.fork(script, [], { serviceName: 'codeverse-engine', stdio: 'pipe' });
  } catch (error) {
    throw new Error(`引擎进程启动失败：${error instanceof Error ? error.message : String(error)}`);
  }
  host.on('message', (message: unknown) => {
    if (!message || typeof message !== 'object') return;
    const payload = message as { type?: string; reqId?: string; trace?: Trace; message?: string; pythonReady?: boolean };
    if (payload.type === 'ready') {
      pythonEngineReady = Boolean(payload.pythonReady);
      return;
    }
    if (payload.type === 'result' && payload.reqId) {
      settleEngine(payload.reqId, (pending) => {
        if (payload.trace) pending.resolve(payload.trace);
        else pending.reject(new Error('引擎返回了空轨迹'));
      });
    } else if (payload.type === 'error' && payload.reqId) {
      settleEngine(payload.reqId, (pending) => pending.reject(new Error(payload.message ?? '引擎执行失败')));
    }
  });
  host.on('exit', (code) => {
    const message = `[engine] utility process exited: code=${code ?? 'null'}`;
    console.error(message);
    try {
      fs.appendFileSync(path.join(app.getPath('userData'), 'engine.log'), `${new Date().toISOString()} ${message}\n`);
    } catch {
      // 日志失败不影响重试
    }
    engineHost = null;
    rejectAllEngine('引擎进程已退出，请重试');
  });
  host.stderr?.on('data', (chunk) => {
    const text = String(chunk).trim();
    if (!text) return;
    console.error(`[engine:stderr] ${text.slice(0, 4000)}`);
    try {
      fs.appendFileSync(path.join(app.getPath('userData'), 'engine.log'), `${new Date().toISOString()} ${text.slice(0, 4000)}\n`);
    } catch {
      // 忽略日志写入失败
    }
  });
  engineHost = host;
  return host;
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

  win.webContents.on('console-message', (details) => {
    if (isSmoke) console.log(`[renderer] ${details.message}`);
  });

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
    const query = isSmoke ? smokeArg('smoke-query', 'CODEVERSE_SMOKE_QUERY') : '';

    // 带 --smoke-project 时首屏先停在 home：注入 localStorage 后再跳到目标深链，
    // 避免页面在注入前就执行深链副作用并把旧状态写回存储。
    const hasProject = isSmoke && Boolean(smokeArg('smoke-project', 'CODEVERSE_SMOKE_PROJECT'));
    void win.loadURL(`app://bundle/index.html${query && !hasProject ? `?${query}` : ''}`);
  }

  win.webContents.on('did-finish-load', () => {
    if (isSmoke) void startSmoke(win);
  });

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });
}

let smokeProjectInjected = false;

/**
 * 截图/回归入口：可先注入隔离的工程与绑定配置（--smoke-project），
 * 再等待渲染、执行可选的操作脚本（--smoke-script），最后截图并写出操作记录。
 * 只在 --smoke 下启用；写入的是本进程专属 user-data-dir，不触碰用户数据。
 */
async function startSmoke(win: BrowserWindow): Promise<void> {
  const projectPath = smokeArg('smoke-project', 'CODEVERSE_SMOKE_PROJECT');

  if (projectPath && !smokeProjectInjected) {
    smokeProjectInjected = true;
    try {
      const payload = JSON.parse(fs.readFileSync(projectPath, 'utf8')) as {
        storage?: Record<string, string>;
        session?: Record<string, string>;
        /** 注入完成后要打开的深链；不写则原地 reload */
        query?: string;
      };
      const storage = Object.entries(payload.storage ?? {});
      const session = Object.entries(payload.session ?? {});
      if (storage.length > 0 || session.length > 0) {
        const script = [
          ...storage.map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`),
          ...session.map(([key, value]) => `sessionStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`),
        ].join('');
        await win.webContents.executeJavaScript(`${script} true`);
        // 注入后重新加载到目标深链。首屏（注入前）用无参数的 home，避免页面在注入前
        // 就执行深链副作用（例如 ?algo= 触发导入，把旧工程写回 localStorage 覆盖注入值）。
        const target = `app://bundle/index.html${payload.query ? `?${payload.query}` : ''}`;
        void win.loadURL(target);
        return;
      }
    } catch (err) {
      console.error(`[smoke] 注入工程失败: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  await captureSmoke(win);
}

async function captureSmoke(win: BrowserWindow): Promise<void> {
  const out = smokeArg('smoke-out', 'CODEVERSE_SMOKE_OUT') || path.join(__dirname, '..', '..', 'docs', 'screenshots', '00-home.png');
  const waitArg = smokeArg('smoke-wait', 'CODEVERSE_SMOKE_WAIT');
  const waitMs = waitArg ? Number(waitArg) : 1600;
  const scrollArg = smokeArg('smoke-scroll', 'CODEVERSE_SMOKE_SCROLL');
  const scrollY = scrollArg ? Number(scrollArg) : undefined;
  await new Promise((resolve) => setTimeout(resolve, Number.isFinite(waitMs) ? Math.max(400, waitMs) : 1600));

  // 可选操作脚本：在渲染进程执行并返回 JSON，用于点击/滚动/量测的可复核记录。
  const scriptPath = smokeArg('smoke-script', 'CODEVERSE_SMOKE_SCRIPT');
  if (scriptPath) {
    try {
      const body = fs.readFileSync(scriptPath, 'utf8');
      const result = await win.webContents.executeJavaScript(`(async () => { ${body} })()`, true);
      const recordPath = out.replace(/\.png$/i, '.json');
      fs.mkdirSync(path.dirname(recordPath), { recursive: true });
      fs.writeFileSync(recordPath, JSON.stringify(result, null, 2));
      console.log(`[smoke] 操作记录: ${recordPath}`);
    } catch (err) {
      console.error(`[smoke] 操作脚本失败: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (Number.isFinite(scrollY)) {
    await win.webContents.executeJavaScript(`window.scrollTo(0, ${Math.max(0, Number(scrollY))})`).catch(() => undefined);
  }
  if (process.env.SMOKE_DUMP === '1') {
    const text = await win.webContents.executeJavaScript('document.body.innerText').catch(() => '');
    fs.writeFileSync(`${out}.txt`, String(text));
    const layout = await win.webContents
      .executeJavaScript(
        'JSON.stringify({scrollY:window.scrollY, ticks:document.querySelectorAll(".playerbar__tick").length, tickPositions:[...document.querySelectorAll(".playerbar__tick")].slice(0,12).map((e)=>e.style.left)})',
      )
      .catch(() => '');
    console.log(`[smoke] dump: ${String(text).length} chars -> ${out}.txt ${layout}`);
  }
  const image = await win.webContents.capturePage();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, image.toPNG());
  console.log(`[smoke] 截图已保存: ${out}`);
  if (engineHost) {
    engineHost.kill();
    engineHost = null;
  }
  app.exit(0);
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
    version: process.env.CODEVERSE_TEST_LABEL?.trim() || app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    pythonReady: fs.existsSync(pythonRuntimePath()),
    cxxReady: cppCompilerAvailable(),
    packaged: app.isPackaged,
  }));

  ipcMain.handle('engine:info', () => ({
    available: true,
    python: pythonEngineReady || fs.existsSync(pythonRuntimePath()),
    cxx: cppCompilerAvailable(),
  }));

  ipcMain.handle('engine:compile', async (_event, request: CompileRequest): Promise<CompileResult> => {
    if (
      !request ||
      !Array.isArray(request.files) ||
      request.files.length === 0 ||
      request.files.length > 24 ||
      request.files.some((file) => typeof file?.source !== 'string' || file.source.length > 400_000)
    ) {
      return { ok: false, compiler: '', diagnostics: [], output: '', error: '非法的编译请求' };
    }
    return compileCpp(request);
  });

  ipcMain.handle('engine:lint', (_event, request: LintRequest): LintResult => {
    if (
      !request ||
      !Array.isArray(request.files) ||
      request.files.length === 0 ||
      request.files.length > 24 ||
      request.files.some((file) => typeof file?.source !== 'string' || file.source.length > 400_000)
    ) {
      return { diagnostics: [] };
    }
    if (request.language === 'python') return { diagnostics: [] };
    if (request.language !== 'c' && request.language !== 'cpp') return { diagnostics: [] };
    return { diagnostics: lintC({ files: request.files, entry: request.entry, language: request.language }) };
  });

  ipcMain.handle('engine:run', async (_event, request: EngineRequest) => {
    if (
      !request ||
      typeof request.reqId !== 'string' ||
      !Array.isArray(request.files) ||
      request.files.length === 0 ||
      request.files.length > 24 ||
      request.files.some((file) => typeof file?.source !== 'string' || file.source.length > 400_000)
    ) {
      throw new Error('非法的引擎请求');
    }
    if (request.language !== 'c' && request.language !== 'cpp' && request.language !== 'python' && request.language !== 'native') {
      throw new Error('不支持的代码语言');
    }
    if (request.language === 'native' && !isDev && process.env.CODEVERSE_ENABLE_NATIVE !== '1') {
      throw new Error('原生执行不在 1.4 支持范围；仅开发/研究开关可用');
    }
    const runOnce = async (): Promise<Trace> => {
      const host = ensureEngineHost();
      return await new Promise<Trace>((resolve, reject) => {
        const timer = setTimeout(() => {
          settleEngine(request.reqId, (pending) => pending.reject(new Error('引擎响应超时（30 秒）')));
        }, 30_000);
        enginePending.set(request.reqId, { resolve, reject, timer });
        try {
          host.postMessage(request);
        } catch (error) {
          settleEngine(request.reqId, (pending) =>
            pending.reject(error instanceof Error ? error : new Error(String(error))),
          );
        }
      });
    };
    try {
      return await runOnce();
    } catch (error) {
      // 引擎宿主偶发退出（杀毒软件、系统回收、安装更新）时自动重启并重试一次
      if (error instanceof Error && error.message.includes('引擎进程已退出')) {
        console.error('[engine] host exited during run, retrying once');
        await new Promise((resolve) => setTimeout(resolve, 250));
        return await runOnce();
      }
      throw error;
    }
  });

  ipcMain.handle('engine:cancel', async (_event, reqId: unknown) => {
    if (typeof reqId === 'string') {
      void cancelCompile(reqId);
      if (engineHost) engineHost.postMessage({ type: 'cancel', reqId });
    }
  });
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
    const testUserData = process.env.CODEVERSE_USER_DATA_DIR?.trim();
    if (testUserData) app.setPath('userData', testUserData);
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

  app.on('before-quit', () => {
    if (engineHost) {
      engineHost.kill();
      engineHost = null;
    }
  });
}
