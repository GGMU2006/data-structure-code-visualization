/**
 * 内建函数需要的纯逻辑：printf 格式串、scanf 输入扫描、确定性随机数。
 *
 * 这里不直接访问堆；exec 通过 helpers 提供字符串读取/指针格式化。
 */

import type { CValue } from './values';
import { fail } from './errors';

export interface PrintfHelpers {
  asInt(value: CValue): number;
  asFloat(value: CValue): number;
  asString(value: CValue): string;
  asPointer(value: CValue): string;
}

interface FormatSpec {
  flags: string;
  width?: number;
  precision?: number;
  length: string;
  conv: string;
}

export type FormatToken = string | FormatSpec;

function parseFormatTokens(format: string): FormatToken[] {
  const tokens: FormatToken[] = [];
  let text = '';
  let i = 0;
  while (i < format.length) {
    const ch = format[i];
    if (ch !== '%') {
      text += ch;
      i += 1;
      continue;
    }
    if (format[i + 1] === '%') {
      text += '%';
      i += 2;
      continue;
    }
    if (text) {
      tokens.push(text);
      text = '';
    }
    const start = i;
    i += 1;
    let flags = '';
    while (i < format.length && /[-+0 #]/.test(format[i])) {
      flags += format[i];
      i += 1;
    }
    let widthText = '';
    while (i < format.length && /[0-9]/.test(format[i])) {
      widthText += format[i];
      i += 1;
    }
    let precision: number | undefined;
    if (format[i] === '.') {
      i += 1;
      let precisionText = '';
      while (i < format.length && /[0-9]/.test(format[i])) {
        precisionText += format[i];
        i += 1;
      }
      precision = precisionText === '' ? 0 : Number(precisionText);
    }
    let length = '';
    if (format[i] === 'l' && format[i + 1] === 'l') {
      length = 'll';
      i += 2;
    } else if (format[i] === 'l' || format[i] === 'h' || format[i] === 'L') {
      length = format[i];
      i += 1;
    }
    const conv = format[i] ?? '';
    i += 1;
    if (!conv) {
      tokens.push(format.slice(start));
      break;
    }
    tokens.push({
      flags,
      width: widthText === '' ? undefined : Number(widthText),
      precision,
      length,
      conv,
    });
  }
  if (text) tokens.push(text);
  return tokens;
}

function pad(text: string, spec: FormatSpec, numeric: boolean): string {
  const width = spec.width ?? 0;
  if (text.length >= width) return text;
  const fill = spec.flags.includes('0') && numeric && !spec.flags.includes('-') ? '0' : ' ';
  const padCount = width - text.length;
  if (spec.flags.includes('-')) return text + ' '.repeat(padCount);
  if (fill === '0' && (text.startsWith('-') || text.startsWith('+'))) {
    return text[0] + fill.repeat(padCount) + text.slice(1);
  }
  return fill.repeat(padCount) + text;
}

function formatFloatValue(value: number, spec: FormatSpec): string {
  const precision = spec.precision ?? 6;
  let text: string;
  if (spec.conv === 'e' || spec.conv === 'E') {
    text = value.toExponential(precision);
    if (spec.conv === 'E') text = text.toUpperCase();
  } else if (spec.conv === 'g' || spec.conv === 'G') {
    text = String(Number(value.toPrecision(Math.max(1, precision))));
  } else {
    text = value.toFixed(precision);
  }
  if (spec.flags.includes('+') && value >= 0) text = `+${text}`;
  return text;
}

function formatUnsigned(n: number, bits: number): string {
  if (bits >= 64) return BigInt.asUintN(64, BigInt(Math.trunc(n))).toString();
  return String(Math.trunc(n) >>> 0);
}

function formatUnsignedBase(n: number, bits: number, base: 8 | 16): string {
  if (bits >= 64) return BigInt.asUintN(64, BigInt(Math.trunc(n))).toString(base);
  return (Math.trunc(n) >>> 0).toString(base);
}

/** 根据 printf 格式串渲染输出；格式错误抛中文错误 */
export function formatPrintf(format: string, args: CValue[], helpers: PrintfHelpers, file: string, line: number): string {
  const tokens = parseFormatTokens(format);
  let out = '';
  let argIndex = 0;
  for (const token of tokens) {
    if (typeof token === 'string') {
      out += token;
      continue;
    }
    const spec = token;
    if (spec.conv === 'n') {
      // 不写回内存，避免不安全行为
      argIndex += 1;
      continue;
    }
    if (argIndex >= args.length) {
      fail(file, line, 'printf 的参数数量不足', '请检查格式串中占位符与参数是否一一对应。');
    }
    const arg = args[argIndex];
    argIndex += 1;
    switch (spec.conv) {
      case 'd':
      case 'i': {
        const n = helpers.asInt(arg);
        let text = spec.length === 'll' ? String(BigInt.asIntN(64, BigInt(Math.trunc(n)))) : String(n | 0);
        if (spec.flags.includes('+') && n >= 0) text = `+${text}`;
        out += pad(text, spec, true);
        break;
      }
      case 'u':
      case 'x':
      case 'X':
      case 'o': {
        const n = helpers.asInt(arg);
        const bits = spec.length === 'll' ? 64 : spec.length === 'l' ? 64 : 32;
        if (spec.conv === 'u') {
          out += pad(formatUnsigned(n, bits), spec, true);
        } else if (spec.conv === 'o') {
          out += pad(formatUnsignedBase(n, bits, 8), spec, true);
        } else {
          const hex = formatUnsignedBase(n, bits, 16);
          out += pad(spec.conv === 'X' ? hex.toUpperCase() : hex, spec, true);
        }
        break;
      }
      case 'f':
      case 'F':
      case 'e':
      case 'E':
      case 'g':
      case 'G': {
        out += pad(formatFloatValue(helpers.asFloat(arg), spec), spec, true);
        break;
      }
      case 'c': {
        const ch = String.fromCharCode(helpers.asInt(arg) & 0xff);
        out += pad(ch, spec, false);
        break;
      }
      case 's': {
        let text = helpers.asString(arg);
        if (spec.precision !== undefined) text = text.slice(0, spec.precision);
        out += pad(text, spec, false);
        break;
      }
      case 'p': {
        out += pad(helpers.asPointer(arg), spec, false);
        break;
      }
      default: {
        // 未知格式：保留原文，避免把程序直接判死
        out += `%${spec.flags}${spec.width ?? ''}${spec.conv}`;
        break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// scanf
// ---------------------------------------------------------------------------

export interface ScanSpec {
  conv: string;
  /** '', 'h', 'l', 'll' */
  length: string;
}

export type ScanToken = { t: 'ws' } | { t: 'lit'; text: string } | { t: 'spec'; spec: ScanSpec };

export function parseScanFormat(format: string): ScanToken[] {
  const tokens: ScanToken[] = [];
  let i = 0;
  let literal = '';
  const flush = (): void => {
    if (literal) {
      tokens.push({ t: 'lit', text: literal });
      literal = '';
    }
  };
  while (i < format.length) {
    const ch = format[i];
    if (/\s/.test(ch)) {
      flush();
      while (i < format.length && /\s/.test(format[i])) i += 1;
      tokens.push({ t: 'ws' });
      continue;
    }
    if (ch !== '%') {
      literal += ch;
      i += 1;
      continue;
    }
    if (format[i + 1] === '%') {
      literal += '%';
      i += 2;
      continue;
    }
    flush();
    i += 1;
    // 跳过赋值抑制与宽度
    if (format[i] === '*') i += 1;
    while (i < format.length && /[0-9]/.test(format[i])) i += 1;
    let length = '';
    if (format[i] === 'l' && format[i + 1] === 'l') {
      length = 'll';
      i += 2;
    } else if (format[i] === 'l' || format[i] === 'h') {
      length = format[i];
      i += 1;
    }
    const conv = format[i] ?? '';
    i += 1;
    tokens.push({ t: 'spec', spec: { conv, length } });
  }
  flush();
  return tokens;
}

export interface ScanResult {
  count: number;
  next: number;
  hitEof: boolean;
}

/**
 * 从 input[start..] 按 scanf 语义读取；每成功读取一个值调用 onValue。
 * 返回值 count 为成功赋值的项数；输入耗尽且没有成功项时按 C 约定返回 -1。
 */
export function scanInput(
  format: string,
  input: string,
  start: number,
  onValue: (spec: ScanSpec, text: string) => void,
): ScanResult {
  const tokens = parseScanFormat(format);
  let pos = start;
  let count = 0;
  let hitEof = false;
  const skipSpace = (): void => {
    while (pos < input.length && /\s/.test(input[pos])) pos += 1;
  };
  for (const token of tokens) {
    if (token.t === 'ws') {
      skipSpace();
      continue;
    }
    if (token.t === 'lit') {
      if (input.startsWith(token.text, pos)) {
        pos += token.text.length;
        continue;
      }
      break;
    }
    const spec = token.spec;
    if (spec.conv === 'c') {
      if (pos >= input.length) {
        hitEof = true;
        break;
      }
      onValue(spec, input[pos]);
      pos += 1;
      count += 1;
      continue;
    }
    skipSpace();
    if (pos >= input.length) {
      hitEof = true;
      break;
    }
    const rest = input.slice(pos);
    let match: RegExpExecArray | null = null;
    switch (spec.conv) {
      case 'd':
        match = /^[+-]?\d+/.exec(rest);
        break;
      case 'i':
        match = /^[+-]?(?:0[xX][0-9a-fA-F]+|0[0-7]+|\d+)/.exec(rest);
        break;
      case 'u':
        match = /^\d+/.exec(rest);
        break;
      case 'x':
      case 'X':
        match = /^[+-]?(?:0[xX][0-9a-fA-F]+|\d+)/.exec(rest);
        break;
      case 'f':
      case 'e':
      case 'g':
      case 'E':
      case 'G':
        match = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
        break;
      case 's':
        match = /^\S+/.exec(rest);
        break;
      default:
        match = null;
        break;
    }
    if (!match) break;
    onValue(spec, match[0]);
    pos += match[0].length;
    count += 1;
  }
  if (count === 0 && (hitEof || pos >= input.length)) {
    return { count: -1, next: pos, hitEof: true };
  }
  return { count, next: pos, hitEof };
}

// ---------------------------------------------------------------------------
// 确定性随机数（xorshift32，固定种子）
// ---------------------------------------------------------------------------

export class Rng {
  private state = 0x9e3779b9;

  srand(seed: number): void {
    const normalized = seed >>> 0;
    this.state = normalized === 0 ? 0x9e3779b9 : normalized;
  }

  rand(): number {
    let x = this.state >>> 0;
    x ^= (x << 13) >>> 0;
    x ^= x >>> 17;
    x ^= (x << 5) >>> 0;
    this.state = x >>> 0;
    return this.state & 0x7fffffff;
  }
}

/** 把无符号 64 位整数格式化为字符串（供 %llu） */
export function unsigned64(n: number): string {
  return BigInt.asUintN(64, BigInt(Math.trunc(n))).toString();
}
