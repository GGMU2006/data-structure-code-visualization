import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build, context } from 'esbuild';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);

const electronBinary = require('electron') as string;
const viteUrl = { value: '' };

const shared = {
  bundle: true,
  platform: 'node' as const,
  target: 'node22',
  format: 'cjs' as const,
  external: ['electron'],
  sourcemap: 'inline' as const,
  logLevel: 'silent' as const,
  absWorkingDir: root,
};

const entries = [
  { entryPoints: ['electron/main.ts'], outfile: 'dist/main/main.cjs' },
  { entryPoints: ['electron/preload.ts'], outfile: 'dist/main/preload.cjs' },
  { entryPoints: ['electron/engine-host.ts'], outfile: 'dist/main/engine-host.cjs' },
];

function makeRestartPlugin() {
  let first = true;
  return {
    name: 'restart-electron',
    setup(b: { onEnd: (cb: (r: { errors: unknown[] }) => void) => void }) {
      b.onEnd((result) => {
        if (first) {
          first = false;
          return;
        }
        if (result.errors.length === 0) scheduleRestart();
      });
    },
  };
}

let child: ReturnType<typeof spawn> | null = null;
let server: Awaited<ReturnType<typeof createServer>> | null = null;
let restartTimer: ReturnType<typeof setTimeout> | null = null;
let quitting = false;
let started = false;

async function buildOnce(): Promise<void> {
  for (const entry of entries) await build({ ...shared, ...entry });
}

async function startWatchers(): Promise<void> {
  for (const entry of entries) {
    const ctx = await context({ ...shared, ...entry, plugins: [makeRestartPlugin()] });
    await ctx.watch();
  }
}

function startElectron(url: string): void {
  const env = { ...process.env, VITE_DEV_SERVER_URL: url, NODE_ENV: 'development' };
  // 某些宿主环境（IDE / 代理）会注入 ELECTRON_RUN_AS_NODE，导致 Electron 以纯 Node 方式启动
  delete env.ELECTRON_RUN_AS_NODE;
  child = spawn(electronBinary, ['.'], {
    cwd: root,
    stdio: 'inherit',
    env,
  });
  started = true;
  child.on('exit', (code) => {
    child = null;
    if (quitting) return;
    quitting = true;
    void teardown().then(() => process.exit(code ?? 0));
  });
}

function scheduleRestart(): void {
  if (!started || quitting || !viteUrl.value) return;
  if (restartTimer) clearTimeout(restartTimer);
  restartTimer = setTimeout(() => {
    if (!child) return;
    const url = viteUrl.value;
    console.log('[dev] 主进程代码已变更，重启 Electron …');
    child.kill();
    child = null;
    setTimeout(() => startElectron(url), 260);
  }, 320);
}

async function teardown(): Promise<void> {
  if (restartTimer) clearTimeout(restartTimer);
  if (child) {
    const current = child;
    child = null;
    current.kill();
  }
  if (server) {
    try {
      await server.close();
    } catch {
      /* noop */
    }
    server = null;
  }
}

async function main(): Promise<void> {
  fs.mkdirSync(path.join(root, 'dist', 'main'), { recursive: true });
  await buildOnce();

  server = await createServer({
    configFile: path.join(root, 'vite.config.ts'),
    server: { port: 5173, strictPort: true },
  });
  await server.listen();
  viteUrl.value = server.resolvedUrls?.local?.[0] ?? 'http://localhost:5173/';
  console.log(`[dev] Vite 开发服务器: ${viteUrl.value}`);

  startElectron(viteUrl.value);
  await startWatchers();

  const shutdown = async () => {
    if (quitting) return;
    quitting = true;
    await teardown();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((error) => {
  console.error('[dev] 启动失败:', error);
  process.exit(1);
});
