/** 真实 g++ 编译/运行：用于完整 C++ 语法检查与“编译运行（无动画）”。 */
declare const __CODEVERSE_EVIDENCE__: boolean;

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import type { CompileDiagnostic, CompileRequest, CompileResult } from '../shared/compile';

function candidateCompilers(): string[] {
  const list: string[] = [];
  if (process.env.CODEVERSE_CXX) list.push(process.env.CODEVERSE_CXX);
  list.push('g++', 'C:\\mingw64\\bin\\g++.exe', 'C:\\msys64\\mingw64\\bin\\g++.exe');
  return [...new Set(list)];
}

interface RunningCommand {
  child: ReturnType<typeof spawn>;
  cancelled: boolean;
}

/** 正在跑的编译器/程序子进程：reqId → child，取消时要连子进程树一起结束 */
const running = new Map<string, RunningCommand>();
/** 在 spawn 之前就收到的取消 reqId（编译刚结束、程序还没起的间隙） */
const cancelledBeforeSpawn = new Set<string>();
/** 当前活跃的编译 reqId：只有这些 id 才允许写取消标记，避免动画 runId 在 Set 里泄漏 */
const knownCompiles = new Set<string>();

type ChildProcessLike = ReturnType<typeof spawn>;

/** 结束一个子进程（含子进程树）。taskkill 不可用/失败时退回 child.kill()。 */
function killTree(child: ChildProcessLike): void {
  const pid = child.pid;
  if (!pid) return;
  if (process.platform === 'win32') {
    // 异步执行 taskkill，避免取消时阻塞主进程/UI；日志交给 close 事件
    const killer = spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
    killer.on('close', (status) => {
      console.log(`[compile] taskkill pid=${pid} status=${status}`);
      if (status !== 0) killTreeFallback(child);
    });
    killer.on('error', () => {
      console.log(`[compile] taskkill pid=${pid} spawn-error`);
      killTreeFallback(child);
    });
    return;
  }
  killTreeFallback(child);
}

function killTreeFallback(child: ChildProcessLike): void {
  try {
    child.kill();
  } catch {
    // 进程已退出
  }
}

/** 取消一次编译/运行：结束 g++ 或被测程序（含子进程树）。返回是否命中正在跑的任务。 */
export function cancelCompile(reqId: string): boolean {
  // 只给活跃的编译 reqId 记标记：动画 runId 也会走 engine:cancel，不能让它把 Set 撑大
  if (knownCompiles.has(reqId)) cancelledBeforeSpawn.add(reqId);
  const entry = running.get(reqId);
  if (!entry) return false;
  entry.cancelled = true;
  killTree(entry.child);
  return true;
}

function runCommand(
  command: string,
  args: string[],
  options: { cwd: string; input?: string; timeout: number; reqId?: string },
): Promise<{ status: number | null; stdout: string; stderr: string; error?: string; cancelled?: boolean }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: options.cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let settled = false;
    let killed = false;
    const reqId = options.reqId;
    if (reqId) running.set(reqId, { child, cancelled: false });
    const cleanup = () => {
      if (!reqId) return;
      const entry = running.get(reqId);
      if (entry?.child === child) running.delete(reqId);
    };
    const timer = setTimeout(() => {
      if (!settled) {
        // 超时也要连子进程树一起结束，避免被测程序自己 fork 的子进程残留；
        // 不立刻 resolve：等 close（最多 800ms 兜底），避免“取消后立即重跑”时新旧进程竞争
        if (!killed) {
          killed = true;
          killTree(child);
        }
        setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({ status: null, stdout, stderr: `${stderr}\n[超时] 编译/运行超过 ${options.timeout / 1000} 秒` });
        }, 800);
      }
    }, options.timeout);
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
      // 只杀一次：每个 chunk 都 kill 会重复 spawn taskkill
      if (stdout.length > 200_000 && !killed) {
        killed = true;
        killTree(child);
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({ status: null, stdout, stderr, error: error.message });
    });
    child.on('close', (status) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      const wasCancelled = reqId ? cancelledBeforeSpawn.has(reqId) : false;
      // 不在这里删除取消标记：cancel 可能发生在“编译刚结束、程序还没起”的间隙，
      // 标记留给 compileCpp 在启动被测程序前再检查一次并消费。
      resolve({ status, stdout, stderr, cancelled: wasCancelled });
    });
    if (reqId && cancelledBeforeSpawn.has(reqId) && !killed) {
      killed = true;
      killTree(child);
    }
    if (options.input !== undefined) child.stdin.end(options.input);
    else child.stdin.end();
  });
}

function parseDiagnostics(stderr: string, root: string, entry: string, files: Array<{ id: string; path: string }>): CompileDiagnostic[] {
  const diagnostics: CompileDiagnostic[] = [];
  const lines = stderr.split(/\r?\n/);
  for (const line of lines) {
    const match = /^(.*?):(\d+):(\d+):\s+(fatal error|error|warning):\s+(.*)$/.exec(line);
    if (!match) {
      const linkError = /^(.*?):(\d+):\s+(undefined reference to .*)$/.exec(line);
      if (linkError) {
        diagnostics.push({
          file: mapFile(linkError[1], root, entry, files),
          line: Number(linkError[2]) || 1,
          column: 1,
          severity: 'error',
          message: linkError[3],
        });
      }
      continue;
    }
    const [, file, lineText, columnText, kind, message] = match;
    diagnostics.push({
      file: mapFile(file, root, entry, files),
      line: Math.max(1, Number(lineText)),
      column: Math.max(1, Number(columnText)),
      severity: kind === 'warning' ? 'warning' : 'error',
      message,
    });
    if (diagnostics.length >= 30) break;
  }
  // 没有行号的 fatal error（例如找不到头文件）也要展示
  if (diagnostics.length === 0 && stderr.trim()) {
    diagnostics.push({ file: entry, line: 1, column: 1, severity: 'error', message: stderr.trim().slice(0, 800) });
  }
  return diagnostics;
}

function mapFile(raw: string, root: string, entry: string, files: Array<{ id: string; path: string }>): string {
  const normalized = path.resolve(raw);
  const relative = path.relative(root, normalized).replace(/\\/g, '/');
  const byPath = files.find((file) => file.path === relative);
  if (byPath) return byPath.id;
  const base = path.basename(raw);
  const byBase = files.find((file) => path.basename(file.path) === base);
  return byBase?.id ?? entry;
}

export async function compileCpp(request: CompileRequest): Promise<CompileResult> {
  const reqId = request.reqId;
  const files = Array.isArray(request?.files) ? request.files.filter((file) => file && typeof file.source === 'string') : [];
  if (files.length === 0) {
    return { ok: false, compiler: '', diagnostics: [], output: '', error: '没有可编译的源文件' };
  }
  const entry = files.some((file) => file.id === request.entry) ? request.entry : files[0].id;
  // 编译临时目录：优先 CODEVERSE_COMPILE_TMP（证据脚本指到 F:，避免占用紧张的 C:）
  const baseTmp = process.env.CODEVERSE_COMPILE_TMP?.trim() || os.tmpdir();
  let tmp = '';
  try {
    tmp = fs.mkdtempSync(path.join(baseTmp, 'codeverse-cpp-'));
  } catch (caught) {
    return {
      ok: false,
      compiler: '',
      diagnostics: [],
      output: '',
      error: `无法创建编译临时目录（${caught instanceof Error ? caught.message : String(caught)}）`,
    };
  }
  const root = path.join(tmp, 'src');
  const entryFile = files.find((file) => file.id === entry) ?? files[0];
  const entryPath = path.join(root, entryFile.path);
  const exePath = path.join(tmp, process.platform === 'win32' ? 'program.exe' : 'program');
  const compiler = candidateCompilers()[0];

  try {
    // 注册活跃编译 reqId 与写源文件都放进 try：任何 FS 异常都会走 finally 清理，不会漏 knownCompiles
    if (reqId) knownCompiles.add(reqId);
    fs.mkdirSync(root, { recursive: true });
    for (const file of files) {
      const target = path.join(root, file.path.replace(/^[\\/]+/, ''));
      if (!target.startsWith(root)) continue;
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, file.source, 'utf8');
    }
    const commonArgs = ['-std=c++17', '-O0', '-pipe', '-fdiagnostics-color=never', '-fno-diagnostics-show-caret'];
    const compileArgs =
      request.mode === 'check'
        ? [...commonArgs, '-fsyntax-only', entryPath]
        : [...commonArgs, entryPath, '-o', exePath];
    const compiled = await runCommand(compiler, compileArgs, { cwd: root, timeout: 20_000, reqId: request.reqId });
    if (compiled.error) {
      return {
        ok: false,
        compiler,
        diagnostics: [],
        output: '',
        error: `未找到可用的 g++ 编译器（${compiled.error}）。请安装 MinGW-w64 并把 g++ 加入 PATH。`,
      };
    }
    const diagnostics = parseDiagnostics(compiled.stderr, root, entry, files);
    if (request.reqId && cancelledBeforeSpawn.has(request.reqId)) {
      cancelledBeforeSpawn.delete(request.reqId);
      return { ok: false, compiler, diagnostics, output: '', error: '已取消编译/运行' };
    }
    if (compiled.status !== 0) {
      return { ok: false, compiler, diagnostics, output: compiled.stdout };
    }
    if (request.mode === 'check') return { ok: true, compiler, diagnostics, output: '' };

    const executed = await runCommand(exePath, [], { cwd: root, input: request.stdin ?? '', timeout: 8_000, reqId: request.reqId });
    const output = `${executed.stdout}${executed.stderr}`;
    return {
      ok: executed.status === 0 && !executed.cancelled,
      compiler,
      diagnostics,
      output: executed.cancelled ? '已取消运行' : output.length > 100_000 ? `${output.slice(0, 100_000)}\n[输出已截断]` : output,
      error: executed.cancelled ? '已取消运行' : executed.error,
    };
  } finally {
    if (reqId) {
      // 成功/失败/取消都要清掉本次的标记与活跃登记，避免 Set 无界增长
      knownCompiles.delete(reqId);
      cancelledBeforeSpawn.delete(reqId);
    }
    try {
      fs.rmSync(tmp, { recursive: true, force: true });
    } catch {
      // Windows 上 exe 偶发占用，忽略清理失败
    }
  }
}

export function cppCompilerAvailable(): boolean {
  const evidenceBuild = typeof __CODEVERSE_EVIDENCE__ === 'undefined' ? true : __CODEVERSE_EVIDENCE__;
  // 仅证据构建的 smoke 生效；正式包设置这两个变量也不会影响真实检测
  if (evidenceBuild && process.env.CODEVERSE_FORCE_NO_CXX === '1' && process.env.CODEVERSE_SMOKE === '1') return false;
  for (const candidate of candidateCompilers()) {
    try {
      const result = spawnSync(candidate, ['--version'], { timeout: 2000, windowsHide: true });
      if (result.status === 0) return true;
    } catch {
      // 继续尝试下一个候选
    }
  }
  return false;
}
