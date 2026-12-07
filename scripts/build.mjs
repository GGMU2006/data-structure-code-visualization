import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { build as viteBuild } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);

// extraResources 的来源目录（Python 运行时由 scripts/fetch-python.mjs 填充）
fs.mkdirSync(path.join(root, 'vendor', 'python'), { recursive: true });

const evidenceBuild = process.env.CODEVERSE_EVIDENCE_BUILD === '1';

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  minify: true,
  logLevel: 'info',
  absWorkingDir: root,
  define: {
    __CODEVERSE_EVIDENCE__: JSON.stringify(evidenceBuild),
    __CODEVERSE_SMOKE_TOKEN__: JSON.stringify(evidenceBuild ? 'evidence' : ''),
  },
};

async function main() {
  const t0 = Date.now();
  await build({ ...shared, entryPoints: ['electron/main.ts'], outfile: 'dist/main/main.cjs' });
  await build({ ...shared, entryPoints: ['electron/preload.ts'], outfile: 'dist/main/preload.cjs' });
  await build({ ...shared, entryPoints: ['electron/engine-host.ts'], outfile: 'dist/main/engine-host.cjs' });
  await build({ ...shared, entryPoints: ['electron/cinterp-worker.ts'], outfile: 'dist/main/cinterp-worker.cjs' });
  await build({ ...shared, entryPoints: ['electron/native-worker.ts'], outfile: 'dist/main/native-worker.cjs' });
  fs.copyFileSync(path.join(root, 'engine', 'native', 'gdb_snapshot.py'), path.join(root, 'dist', 'main', 'gdb_snapshot.py'));
  // Python 追踪脚本需要在运行时作为真实文件被 python.exe 读取
  fs.copyFileSync(path.join(root, 'engine', 'pytracer', 'tracer.py'), path.join(root, 'dist', 'main', 'tracer.py'));
  await viteBuild({ configFile: path.join(root, 'vite.config.ts'), mode: 'production' });
  console.log(`[build] 完成，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((error) => {
  console.error('[build] 失败:', error);
  process.exit(1);
});
