/**
 * 极简 C 预处理器。
 *
 * 支持：
 * - `#include <系统头>`：直接忽略；
 * - `#include "本地文件"`：在传入 files 中按 path 匹配并做文本包含，保留原始 (file,line) 映射；
 * - `#define` 对象宏与简单函数宏（文本替换，支持参数与嵌套展开）；
 * - `#ifdef / #ifndef / #if / #else / #elif / #endif` 简单条件；
 * - `#undef`、`#pragma`、行尾 `\` 续行。
 *
 * 不支持 `#` 字符串化、`##` 连接、多行函数宏调用等重特性；遇到会保留原文交给解析器报错。
 */

import type { CErrorInfo } from './errors';
import { CError } from './errors';

export interface PpSourceFile {
  id: string;
  path: string;
  source: string;
}

export interface PpLoc {
  file: string;
  line: number;
}

export interface PreprocessResult {
  lines: string[];
  map: PpLoc[];
}

interface Macro {
  name: string;
  /** null 表示对象宏 */
  params: string[] | null;
  body: string;
}

interface CondFrame {
  parentActive: boolean;
  /** 当前这层是否输出 */
  active: boolean;
  /** 是否已有分支命中（用于 #else / #elif） */
  taken: boolean;
  seenElse: boolean;
}

const MAX_INCLUDE_DEPTH = 16;
const MAX_MACRO_DEPTH = 32;

const PREDEFINED = new Map<string, Macro>([
  ['NULL', { name: 'NULL', params: null, body: '((void *)0)' }],
  ['true', { name: 'true', params: null, body: '1' }],
  ['false', { name: 'false', params: null, body: '0' }],
  ['EOF', { name: 'EOF', params: null, body: '(-1)' }],
  ['M_PI', { name: 'M_PI', params: null, body: '(3.14159265358979323846)' }],
  ['CHAR_MIN', { name: 'CHAR_MIN', params: null, body: '(-128)' }],
  ['CHAR_MAX', { name: 'CHAR_MAX', params: null, body: '127' }],
  ['SCHAR_MIN', { name: 'SCHAR_MIN', params: null, body: '(-128)' }],
  ['SCHAR_MAX', { name: 'SCHAR_MAX', params: null, body: '127' }],
  ['SHRT_MIN', { name: 'SHRT_MIN', params: null, body: '(-32768)' }],
  ['SHRT_MAX', { name: 'SHRT_MAX', params: null, body: '32767' }],
  ['INT_MIN', { name: 'INT_MIN', params: null, body: '(-2147483647 - 1)' }],
  ['INT_MAX', { name: 'INT_MAX', params: null, body: '2147483647' }],
  ['LONG_MIN', { name: 'LONG_MIN', params: null, body: '(-9223372036854775807LL - 1)' }],
  ['LONG_MAX', { name: 'LONG_MAX', params: null, body: '9223372036854775807LL' }],
  ['LLONG_MIN', { name: 'LLONG_MIN', params: null, body: '(-9223372036854775807LL - 1)' }],
  ['LLONG_MAX', { name: 'LLONG_MAX', params: null, body: '9223372036854775807LL' }],
  ['UCHAR_MAX', { name: 'UCHAR_MAX', params: null, body: '255U' }],
  ['USHRT_MAX', { name: 'USHRT_MAX', params: null, body: '65535U' }],
  ['UINT_MAX', { name: 'UINT_MAX', params: null, body: '4294967295U' }],
  ['ULONG_MAX', { name: 'ULONG_MAX', params: null, body: '18446744073709551615ULL' }],
  ['ULLONG_MAX', { name: 'ULLONG_MAX', params: null, body: '18446744073709551615ULL' }],
  ['RAND_MAX', { name: 'RAND_MAX', params: null, body: '2147483647' }],
  ['INT_MAX', { name: 'INT_MAX', params: null, body: '2147483647' }],
  ['INT_MIN', { name: 'INT_MIN', params: null, body: '(-2147483647 - 1)' }],
  ['LLONG_MAX', { name: 'LLONG_MAX', params: null, body: '9223372036854775807LL' }],
  ['LLONG_MIN', { name: 'LLONG_MIN', params: null, body: '(-9223372036854775807LL - 1)' }],
]);

function normPath(p: string): string {
  const parts = p.replace(/\\/g, '/').split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0) stack.pop();
      continue;
    }
    stack.push(part);
  }
  return stack.join('/').toLowerCase();
}

const SYSTEM_HEADERS = new Set([
  'stdio.h',
  'stdlib.h',
  'string.h',
  'stdbool.h',
  'stddef.h',
  'stdint.h',
  'limits.h',
  'math.h',
  'ctype.h',
  'assert.h',
  'time.h',
  'stdarg.h',
  'float.h',
  'errno.h',
  'malloc.h',
  // C++ 常用头文件：允许 #include，但 STL 用法会在 cppcheck 中给出明确提示
  'iostream',
  'iomanip',
  'fstream',
  'sstream',
  'vector',
  'string',
  'algorithm',
  'map',
  'set',
  'unordered_map',
  'unordered_set',
  'queue',
  'stack',
  'deque',
  'utility',
  'memory',
  'initializer_list',
  'cstdio',
  'cstdlib',
  'cstring',
  'cmath',
  'cctype',
  'climits',
  'cstdint',
  'bits/stdc++.h',
  'memory.h',
]);

function dirOf(p: string): string {
  const n = p.replace(/\\/g, '/');
  const idx = n.lastIndexOf('/');
  return idx >= 0 ? n.slice(0, idx) : '';
}

function isIdentStart(ch: string): boolean {
  return /[A-Za-z_]/.test(ch);
}

function isIdentPart(ch: string): boolean {
  return /[A-Za-z0-9_]/.test(ch);
}

/** 从 start（指向开括号）开始找配对的闭括号，跳过字符串/字符字面量 */
function findMatchingParen(text: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      while (i < text.length) {
        if (text[i] === '\\') {
          i += 2;
          continue;
        }
        if (text[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return -1;
}

function splitArgs(text: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let current = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      current += ch;
      i += 1;
      while (i < text.length) {
        current += text[i];
        if (text[i] === '\\') {
          i += 1;
          if (i < text.length) current += text[i];
          i += 1;
          continue;
        }
        if (text[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) {
      args.push(current.trim());
      current = '';
      i += 1;
      continue;
    }
    current += ch;
    i += 1;
  }
  args.push(current.trim());
  if (args.length === 1 && args[0] === '') return [];
  return args;
}

/** 仅替换完整标识符，跳过字符串/字符字面量 */
function substituteParams(body: string, params: string[], args: string[]): string {
  const lookup = new Map<string, string>();
  params.forEach((p, i) => lookup.set(p, args[i] ?? ''));
  let out = '';
  let i = 0;
  while (i < body.length) {
    const ch = body[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < body.length) {
        out += body[i];
        if (body[i] === '\\') {
          i += 1;
          if (i < body.length) out += body[i];
          i += 1;
          continue;
        }
        if (body[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < body.length && isIdentPart(body[j])) j += 1;
      const word = body.slice(i, j);
      const replacement = lookup.get(word);
      out += replacement !== undefined ? replacement : word;
      i = j;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/**
 * 文本宏展开。返回展开后的单行文本。
 * 使用 macros 的当前快照（调用方保证宏表已更新）。
 */
function expandLine(line: string, macros: Map<string, Macro>, depth = 0): string {
  if (depth > MAX_MACRO_DEPTH) return line;
  let out = '';
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < line.length) {
        out += line[i];
        if (line[i] === '\\') {
          i += 1;
          if (i < line.length) out += line[i];
          i += 1;
          continue;
        }
        if (line[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < line.length && isIdentPart(line[j])) j += 1;
      const word = line.slice(i, j);
      const macro = macros.get(word);
      if (!macro) {
        out += word;
        i = j;
        continue;
      }
      if (macro.params === null) {
        const expanded = expandLine(macro.body, macros, depth + 1);
        out += expanded;
        i = j;
        continue;
      }
      // 函数宏：必须紧跟（可含空白）左括号
      let k = j;
      while (k < line.length && /\s/.test(line[k])) k += 1;
      if (k >= line.length || line[k] !== '(') {
        out += word;
        i = j;
        continue;
      }
      const close = findMatchingParen(line, k);
      if (close < 0) {
        out += word;
        i = j;
        continue;
      }
      const args = splitArgs(line.slice(k + 1, close));
      if (args.length !== macro.params.length) {
        // 参数个数不匹配：保留原文，让后续解析给出更直观的错误
        out += line.slice(i, close + 1);
        i = close + 1;
        continue;
      }
      const replaced = substituteParams(macro.body, macro.params, args);
      out += expandLine(replaced, macros, depth + 1);
      i = close + 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function stripDirectiveComment(rest: string): string {
  const idx = rest.indexOf('//');
  if (idx < 0) return rest.trim();
  return rest.slice(0, idx).trim();
}

/** 计算 #if 的简单条件：支持 0/1、defined(X)、!defined(X) 及其与 &&/|| 的简单组合 */
function evalIfCondition(raw: string, macros: Map<string, Macro>): boolean {
  let expr = raw;
  expr = expr.replace(/defined\s*\(\s*([A-Za-z_][A-Za-z0-9_]*)\s*\)/g, (_m, name: string) =>
    macros.has(name) ? '1' : '0',
  );
  expr = expr.replace(/defined\s+([A-Za-z_][A-Za-z0-9_]*)/g, (_m, name: string) => (macros.has(name) ? '1' : '0'));
  expr = expandLine(expr, macros).trim();
  // 允许 !、&&、||、( ) 与十进制整数
  if (!/^[\s!&|()0-9xXa-fA-F]*$/.test(expr)) {
    throw new Error('unsupported');
  }
  const tokens = expr.match(/&&|\|\||!=|==|<=|>=|[!()<>]|\d+|[xXa-fA-F]+/g) ?? [];
  let pos = 0;
  const peek = (): string | undefined => tokens[pos];
  const eat = (value: string): boolean => {
    if (tokens[pos] === value) {
      pos += 1;
      return true;
    }
    return false;
  };
  const parseOr = (): boolean => {
    let value = parseAnd();
    while (eat('||')) {
      const rhs = parseAnd();
      value = value || rhs;
    }
    return value;
  };
  const parseAnd = (): boolean => {
    let value = parseUnary();
    while (eat('&&')) {
      const rhs = parseUnary();
      value = value && rhs;
    }
    return value;
  };
  const parseUnary = (): boolean => {
    if (eat('!')) return !parseUnary();
    if (eat('(')) {
      const value = parseOr();
      eat(')');
      return value;
    }
    const tok = peek();
    pos += 1;
    if (tok === undefined) return false;
    return Number(tok) !== 0;
  };
  return parseOr();
}

class Preprocessor {
  private readonly files: PpSourceFile[];

  private readonly byPath = new Map<string, PpSourceFile>();

  private readonly byBase = new Map<string, PpSourceFile[]>();

  private readonly macros = new Map<string, Macro>(PREDEFINED);

  private readonly output: string[] = [];

  private readonly mapping: PpLoc[] = [];

  private readonly condStack: CondFrame[] = [];

  private readonly includeStack: string[] = [];

  constructor(files: PpSourceFile[]) {
    this.files = files;
    for (const file of files) {
      this.byPath.set(normPath(file.path), file);
      const base = normPath(file.path).split('/').pop() ?? normPath(file.path);
      const list = this.byBase.get(base) ?? [];
      list.push(file);
      this.byBase.set(base, list);
    }
  }

  private get active(): boolean {
    return this.condStack.every((frame) => frame.active);
  }

  private resolveInclude(from: PpSourceFile, target: string): PpSourceFile | null {
    const normalized = normPath(target);
    const direct = this.byPath.get(normalized);
    if (direct) return direct;
    const dir = dirOf(from.path);
    const joined = normPath(dir ? `${dir}/${target}` : target);
    const byDir = this.byPath.get(joined);
    if (byDir) return byDir;
    const base = normalized.split('/').pop() ?? normalized;
    const candidates = this.byBase.get(base);
    if (candidates && candidates.length > 0) return candidates[0];
    return null;
  }

  private error(file: string, line: number, message: string, hint?: string): never {
    throw new CError({ file, line, message, hint });
  }

  run(entryId: string): PreprocessResult {
    const entry = this.files.find((f) => f.id === entryId);
    if (!entry) {
      this.error(entryId, 1, `找不到入口文件 ${entryId}`, '请检查 RunCOptions.entry 是否是传入 files 中的 id。');
    }
    this.processFile(entry);
    if (this.condStack.length > 0) {
      this.error(entry.id, 1, '预处理条件指令没有闭合', '请检查 #ifdef / #ifndef / #if 是否有对应的 #endif。');
    }
    return { lines: this.output, map: this.mapping };
  }

  private processFile(file: PpSourceFile): void {
    if (this.includeStack.length >= MAX_INCLUDE_DEPTH) {
      this.error(file.id, 1, '#include 嵌套层数超过上限', `最多支持 ${MAX_INCLUDE_DEPTH} 层文件包含。`);
    }
    if (this.includeStack.includes(file.id)) {
      this.error(
        file.id,
        1,
        `检测到循环 #include：${[...this.includeStack, file.id].join(' -> ')}`,
        '请使用 #ifndef/#define/#endif 头文件保护，或去掉循环包含。',
      );
    }
    this.includeStack.push(file.id);
    try {
      const rawLines = file.source.split(/\r?\n/);
      // 先做行尾续行合并，映射保留首行
      const logical: Array<{ text: string; line: number }> = [];
      for (let i = 0; i < rawLines.length; i += 1) {
        let text = rawLines[i];
        const startLine = i + 1;
        while (/\\\s*$/.test(text) && i + 1 < rawLines.length) {
          text = text.replace(/\\\s*$/, '');
          i += 1;
          text += rawLines[i];
        }
        logical.push({ text, line: startLine });
      }

      for (const item of logical) {
        const trimmed = item.text.trim();
        if (trimmed.startsWith('#')) {
          this.handleDirective(file, item.line, trimmed);
          continue;
        }
        if (!this.active) continue;
        let expanded: string;
        try {
          expanded = expandLine(item.text, this.macros);
        } catch {
          this.error(file.id, item.line, '宏展开失败', '请简化宏定义，避免过深的嵌套或参数不匹配。');
        }
        this.output.push(expanded);
        this.mapping.push({ file: file.id, line: item.line });
      }
    } finally {
      this.includeStack.pop();
    }
  }

  private handleDirective(file: PpSourceFile, line: number, text: string): void {
    const match = /^#\s*([A-Za-z_]+)\s*(.*)$/.exec(text);
    if (!match) {
      if (!this.active) return;
      this.error(file.id, line, '无法识别的预处理指令', '本引擎支持 #include / #define / #undef / #ifdef / #ifndef / #if / #else / #elif / #endif。');
    }
    const name = match[1];
    const rest = stripDirectiveComment(match[2] ?? '');

    if (name === 'ifdef' || name === 'ifndef' || name === 'if') {
      const parentActive = this.active;
      let condition = false;
      if (name === 'ifdef') condition = this.macros.has(rest);
      else if (name === 'ifndef') condition = !this.macros.has(rest);
      else {
        try {
          condition = evalIfCondition(rest, this.macros);
        } catch {
          if (parentActive) {
            this.error(
              file.id,
              line,
              '暂不支持复杂的 #if 条件',
              '仅支持 0/1、defined(X)、!defined(X) 以及简单的 &&/|| 组合。',
            );
          }
          condition = false;
        }
      }
      this.condStack.push({
        parentActive,
        active: parentActive && condition,
        taken: parentActive && condition,
        seenElse: false,
      });
      return;
    }
    if (name === 'else' || name === 'elif') {
      const frame = this.condStack[this.condStack.length - 1];
      if (!frame) {
        this.error(file.id, line, `#${name} 没有匹配的 #if`, '请检查条件编译结构。');
      }
      if (frame.seenElse) {
        this.error(file.id, line, `#${name} 不能出现在 #else 之后`, '请检查条件编译结构。');
      }
      if (name === 'else') {
        frame.seenElse = true;
        frame.active = frame.parentActive && !frame.taken;
        frame.taken = frame.taken || frame.active;
        return;
      }
      let condition = false;
      if (frame.parentActive && !frame.taken) {
        try {
          condition = evalIfCondition(rest, this.macros);
        } catch {
          this.error(file.id, line, '暂不支持复杂的 #elif 条件', '仅支持 0/1、defined(X) 与简单的逻辑组合。');
        }
      }
      frame.active = frame.parentActive && !frame.taken && condition;
      frame.taken = frame.taken || frame.active;
      return;
    }
    if (name === 'endif') {
      if (this.condStack.length === 0) {
        this.error(file.id, line, '#endif 没有匹配的 #if', '请检查条件编译结构。');
      }
      this.condStack.pop();
      return;
    }
    if (!this.active) return;
    if (name === 'include') {
      if (rest.startsWith('<')) return;
      const strMatch = /^"([^"]+)"/.exec(rest);
      if (!strMatch) {
        this.error(file.id, line, '无法解析 #include', '支持 #include <系统头> 或 #include "本地文件.h"。');
      }
      const target = this.resolveInclude(file, strMatch[1]);
      if (!target) {
        const base = normPath(strMatch[1]).split('/').pop() ?? '';
        if (SYSTEM_HEADERS.has(base)) return;
        this.error(
          file.id,
          line,
          `找不到被包含的文件 "${strMatch[1]}"`,
          '请把该文件加入 RunCOptions.files，或改用系统头 <...>（系统头会被忽略）。',
        );
      }
      this.processFile(target);
      return;
    }
    if (name === 'define') {
      this.defineMacro(file, line, rest);
      return;
    }
    if (name === 'undef') {
      this.macros.delete(rest.split(/\s+/)[0] ?? '');
      return;
    }
    if (name === 'pragma' || name === 'line' || name === 'error' || name === 'warning') {
      return;
    }
    this.error(
      file.id,
      line,
      `暂不支持预处理指令 #${name}`,
      '支持 #include / #define / #undef / #ifdef / #ifndef / #if / #else / #elif / #endif。',
    );
  }

  private defineMacro(file: PpSourceFile, line: number, rest: string): void {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)/.exec(rest);
    if (!m) {
      this.error(file.id, line, '#define 缺少宏名', '格式应为 #define NAME 值 或 #define NAME(a,b) 表达式。');
    }
    const macroName = m[1];
    let body = rest.slice(m[0].length);
    let params: string[] | null = null;
    if (body.startsWith('(')) {
      const close = body.indexOf(')');
      if (close < 0) {
        this.error(file.id, line, '#define 函数宏缺少右括号', '格式应为 #define NAME(a,b) 表达式。');
      }
      const rawParams = body.slice(1, close).trim();
      params = rawParams === '' ? [] : rawParams.split(',').map((p) => p.trim()).filter(Boolean);
      if (params.includes('...')) {
        this.error(file.id, line, '暂不支持可变参数宏', '请改用普通函数或固定参数宏。');
      }
      body = body.slice(close + 1);
    }
    if (body.startsWith('##') || body.includes('##')) {
      this.error(file.id, line, '暂不支持宏的 ## 连接符', '请改用普通文本。');
    }
    this.macros.set(macroName, {
      name: macroName,
      params,
      body: body.trim(),
    });
  }
}

/** 预处理入口：失败时抛出 CError（由 runC / parseC 兜底） */
export function preprocess(files: PpSourceFile[], entryId: string): PreprocessResult {
  return new Preprocessor(files).run(entryId);
}

export function preprocessError(err: unknown): CErrorInfo | null {
  return err instanceof CError ? err.info : null;
}
