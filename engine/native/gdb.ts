import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface NativeValue {
  name: string;
  value: {
    kind: 'scalar' | 'pretty' | 'struct' | 'truncated' | 'unavailable' | 'pointer';
    type: string;
    value?: string;
    display?: string;
    address?: string;
    children?: Array<{ name: string; value: NativeValue['value'] }>;
    truncatedChildren?: boolean;
  };
}

export interface NativeSnapshot {
  line: number;
  function: string;
  locals: NativeValue[];
}

export interface NativeProbeResult {
  snapshots: NativeSnapshot[];
  stdout: string;
  completed: boolean;
  recordedSnapshots: number;
  recordingTruncated: boolean;
  compileMs: number;
  gdbMs: number;
  compiler: string;
  debugger: string;
}

export interface NativeProbeOptions {
  stdin?: string;
  maxSnapshots?: number;
  maxChildren?: number;
  maxDepth?: number;
  timeoutMs?: number;
  gdbPath?: string;
  gxxPath?: string;
}

function commandVersion(command: string, args: string[]): string {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 5000 });
  return (result.stdout || result.stderr || '').split(/\r?\n/)[0]?.trim() ?? '';
}

function sourceLines(source: string): number[] {
  return source
    .split(/\r?\n/)
    .map((line, index) => ({ line: line.trim(), number: index + 1 }))
    .filter((entry) => entry.line !== '' && !entry.line.startsWith('//') && !entry.line.startsWith('#'))
    .map((entry) => entry.number)
    .slice(0, 160);
}

function findPrettyPrinters(gxx: string): string | undefined {
  const configured = process.env.CODEVERSE_GDB_PRETTY;
  if (configured) return configured;
  const search = spawnSync(gxx, ['-print-search-dirs'], { encoding: 'utf8', timeout: 5000 });
  const install = /^install:\s*(.+)$/m.exec(search.stdout ?? '')?.[1]?.trim();
  if (!install) return undefined;
  let current = path.resolve(install);
  for (let depth = 0; depth < 7; depth += 1) {
    const share = path.join(current, 'share');
    if (fs.existsSync(share)) {
      for (const entry of fs.readdirSync(share)) {
        const python = path.join(share, entry, 'python');
        if (fs.existsSync(path.join(python, 'libstdcxx', 'v6', 'printers.py'))) return python;
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

/** G0 原型：g++ 编译 + GDB Python 快照；只验证结构化观察可行性。 */
export function probeNative(source: string, options: NativeProbeOptions = {}): NativeProbeResult {
  const gxx = options.gxxPath ?? process.env.CODEVERSE_GXX ?? 'g++';
  const gdb = options.gdbPath ?? process.env.CODEVERSE_GDB ?? 'gdb';
  const timeoutMs = options.timeoutMs ?? 20_000;
  const maxSnapshots = options.maxSnapshots ?? 200;  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codeverse-native-'));
  try {
    const sourcePath = path.join(dir, 'main.cpp');
    const exePath = path.join(dir, process.platform === 'win32' ? 'main.exe' : 'main');
    const stdinPath = path.join(dir, 'stdin.txt');
    const stdoutPath = path.join(dir, 'stdout.txt');
    const snapshotPath = path.join(dir, 'snapshots.jsonl');
    const gdbCommands = path.join(dir, 'probe.gdb');
    fs.writeFileSync(sourcePath, source);
    fs.writeFileSync(stdinPath, options.stdin ?? '');
    const moduleDir = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));
    const snapshotScript = [
      path.join(moduleDir, 'gdb_snapshot.py'),
      path.join(moduleDir, '..', 'engine', 'native', 'gdb_snapshot.py'),
      path.join(process.cwd(), 'engine', 'native', 'gdb_snapshot.py'),
    ].find((candidate) => fs.existsSync(candidate));
    if (!snapshotScript) throw new Error('找不到 gdb_snapshot.py');
    fs.copyFileSync(snapshotScript, path.join(dir, 'gdb_snapshot.py'));

    const compileStart = Date.now();
    const compile = spawnSync(
      gxx,
      ['-std=c++17', '-O0', '-g', '-fno-omit-frame-pointer', '-fno-inline', 'main.cpp', '-o', path.basename(exePath)],
      { cwd: dir, encoding: 'utf8', timeout: timeoutMs },
    );
    if (compile.status !== 0) {
      throw new Error(`g++ 编译失败：${(compile.stderr || compile.stdout || '').slice(0, 2000)}`);
    }
    const compileMs = Date.now() - compileStart;

    const lines = sourceLines(source);
    const pretty = findPrettyPrinters(gxx);
    const commands = [
      'set pagination off',
      'set confirm off',
      'set print elements 128',
      'set print pretty on',
      ...(pretty
        ? [
            `python import sys; sys.path.insert(0, ${JSON.stringify(pretty)}); from libstdcxx.v6 import register_libstdcxx_printers; register_libstdcxx_printers(None)`,
          ]
        : []),
      `source gdb_snapshot.py`,
      ...lines.flatMap((line) => [
        `break main.cpp:${line}`,
        'commands',
        'silent',
        'python snapshot()',
        'continue',
        'end',
      ]),
      `run < "${stdinPath.replaceAll('\\', '/')}" > "${stdoutPath.replaceAll('\\', '/')}"`,
      'quit',
    ];
    fs.writeFileSync(gdbCommands, commands.join('\n'));
    const env = {
      ...process.env,
      CV_OUT: snapshotPath,
      CV_MAX_CHILDREN: String(options.maxChildren ?? 64),
      CV_MAX_DEPTH: String(options.maxDepth ?? 8),
      CV_MAX_SNAPSHOTS: String(maxSnapshots),
    };
    const gdbStart = Date.now();
    const debug = spawnSync(gdb, ['--batch', '-nx', '-x', gdbCommands, path.basename(exePath)], {
      cwd: dir,
      env,
      encoding: 'utf8',
      timeout: Math.max(timeoutMs, 60_000),
    });
    const gdbMs = Date.now() - gdbStart;
    if (debug.status !== 0 && !fs.existsSync(snapshotPath)) {
      throw new Error(`GDB 采集失败：${(debug.stderr || debug.stdout || '').slice(0, 2000)}`);
    }
    const rawLines = fs
      .readFileSync(snapshotPath, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean);
    const snapshots = rawLines
      .slice(0, maxSnapshots)
      .map((line) => JSON.parse(line) as NativeSnapshot);
    return {
      snapshots,
      stdout: fs.existsSync(stdoutPath) ? fs.readFileSync(stdoutPath, 'utf8') : '',
      completed: debug.status === 0,
      recordedSnapshots: rawLines.length,
      recordingTruncated: rawLines.length >= maxSnapshots,
      compileMs,
      gdbMs,
      compiler: commandVersion(gxx, ['--version']),
      debugger: commandVersion(gdb, ['--version']),
    };
  } finally {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Windows 上 GDB 超时后可能短暂持有临时目录；清理失败不影响采集结果。
    }
  }
}
