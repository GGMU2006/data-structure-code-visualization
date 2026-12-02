/** 真实 g++ 编译/运行：用于完整 C++ 语法检查与“编译运行（无动画）”。 */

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

function runCommand(
  command: string,
  args: string[],
  options: { cwd: string; input?: string; timeout: number },
): Promise<{ status: number | null; stdout: string; stderr: string; error?: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: options.cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        child.kill();
        settled = true;
        resolve({ status: null, stdout, stderr: `${stderr}\n[超时] 编译/运行超过 ${options.timeout / 1000} 秒` });
      }
    }, options.timeout);
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
      if (stdout.length > 200_000) child.kill();
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ status: null, stdout, stderr, error: error.message });
    });
    child.on('close', (status) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ status, stdout, stderr });
    });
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
  const files = Array.isArray(request?.files) ? request.files.filter((file) => file && typeof file.source === 'string') : [];
  if (files.length === 0) {
    return { ok: false, compiler: '', diagnostics: [], output: '', error: '没有可编译的源文件' };
  }
  const entry = files.some((file) => file.id === request.entry) ? request.entry : files[0].id;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'codeverse-cpp-'));
  const root = path.join(tmp, 'src');
  fs.mkdirSync(root, { recursive: true });
  for (const file of files) {
    const target = path.join(root, file.path.replace(/^[\\/]+/, ''));
    if (!target.startsWith(root)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file.source, 'utf8');
  }
  const entryFile = files.find((file) => file.id === entry) ?? files[0];
  const entryPath = path.join(root, entryFile.path);
  const exePath = path.join(tmp, process.platform === 'win32' ? 'program.exe' : 'program');
  const compiler = candidateCompilers()[0];

  try {
    const commonArgs = ['-std=c++17', '-O0', '-pipe', '-fdiagnostics-color=never', '-fno-diagnostics-show-caret'];
    const compileArgs =
      request.mode === 'check'
        ? [...commonArgs, '-fsyntax-only', entryPath]
        : [...commonArgs, entryPath, '-o', exePath];
    const compiled = await runCommand(compiler, compileArgs, { cwd: root, timeout: 20_000 });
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
    if (compiled.status !== 0) {
      return { ok: false, compiler, diagnostics, output: compiled.stdout };
    }
    if (request.mode === 'check') return { ok: true, compiler, diagnostics, output: '' };

    const executed = await runCommand(exePath, [], { cwd: root, input: request.stdin ?? '', timeout: 8_000 });
    const output = `${executed.stdout}${executed.stderr}`;
    return {
      ok: executed.status === 0,
      compiler,
      diagnostics,
      output: output.length > 100_000 ? `${output.slice(0, 100_000)}\n[输出已截断]` : output,
      error: executed.error,
    };
  } finally {
    try {
      fs.rmSync(tmp, { recursive: true, force: true });
    } catch {
      // Windows 上 exe 偶发占用，忽略清理失败
    }
  }
}

export function cppCompilerAvailable(): boolean {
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
