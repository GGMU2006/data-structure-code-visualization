/**
 * 词法分析器：输入是预处理后的「行 + 原始位置映射」，输出带原文件行号的 token 流。
 * 注释在词法阶段丢弃；字符串/字符字面量做转义解码。
 */

import type { PreprocessResult } from './preprocess';
import { fail } from './errors';
import { utf8Encode } from './values';

export type TokenKind = 'id' | 'num' | 'str' | 'char' | 'punct' | 'eof';

export interface Token {
  k: TokenKind;
  /** 源码文本（str/char 为解码后的内容） */
  v: string;
  file: string;
  line: number;
  /** num 的数值 */
  num?: number;
  isFloat?: boolean;
  /** 数值后缀：u / l / ll / ul / ull / f */
  suffix?: string;
}

const PUNCT3 = ['<<=', '>>=', '...'];
const PUNCT2 = [
  '->',
  '++',
  '--',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '<<',
  '>>',
  '::',
];
const PUNCT1 = '+-*/%&|^~!<>=?:;,{}[]().#';

const DEC_ESCAPES: Record<string, number> = {
  n: 10,
  t: 9,
  r: 13,
  '0': 0,
  a: 7,
  b: 8,
  f: 12,
  v: 11,
  '\\': 92,
  "'": 39,
  '"': 34,
  '?': 63,
};

function parseEscape(text: string, index: number, file: string, line: number): { code: number; next: number } {
  // index 指向反斜杠后的字符
  const ch = text[index];
  if (ch === undefined) fail(file, line, '字符串/字符字面量中的转义不完整', '反斜杠后需要转义字符。');
  if (ch === 'x' || ch === 'X') {
    let j = index + 1;
    let hex = '';
    while (j < text.length && /[0-9a-fA-F]/.test(text[j])) {
      hex += text[j];
      j += 1;
    }
    if (hex === '') fail(file, line, '\\x 转义缺少十六进制数字', '例如 \\x41 表示字母 A。');
    return { code: parseInt(hex, 16) & 0xff, next: j };
  }
  if (ch >= '0' && ch <= '7') {
    let j = index;
    let oct = '';
    while (j < text.length && oct.length < 3 && text[j] >= '0' && text[j] <= '7') {
      oct += text[j];
      j += 1;
    }
    return { code: parseInt(oct, 8) & 0xff, next: j };
  }
  const code = DEC_ESCAPES[ch];
  if (code === undefined) {
    // C 中未知转义通常就是该字符本身
    return { code: ch.charCodeAt(0) & 0xff, next: index + 1 };
  }
  return { code, next: index + 1 };
}

function decodeLiteralBody(body: string, file: string, line: number): number[] {
  // 返回字节数组：源码中的 Unicode 字符按 UTF-8 编码，\xNN / \NNN 转义直接作为字节
  const bytes: number[] = [];
  let i = 0;
  while (i < body.length) {
    if (body[i] === '\\') {
      const { code, next } = parseEscape(body, i + 1, file, line);
      bytes.push(code & 0xff);
      i = next;
      continue;
    }
    const cp = body.codePointAt(i) ?? 0;
    const chunk = String.fromCodePoint(cp);
    for (const byte of utf8Encode(chunk)) bytes.push(byte);
    i += cp > 0xffff ? 2 : 1;
  }
  return bytes;
}

function scanNumberAt(
  text: string,
  start: number,
  file: string,
  line: number,
): { token: Token; end: number } {
  let i = start;
  const isHex = text[i] === '0' && (text[i + 1] === 'x' || text[i + 1] === 'X');
  if (isHex) {
    i += 2;
    while (i < text.length && /[0-9a-fA-F]/.test(text[i])) i += 1;
  } else {
    while (i < text.length && /[0-9]/.test(text[i])) i += 1;
    if (text[i] === '.' && i + 1 < text.length && /[0-9]/.test(text[i + 1])) {
      i += 1;
      while (i < text.length && /[0-9]/.test(text[i])) i += 1;
    } else if (text[i] === '.' && !/[A-Za-z_]/.test(text[i + 1] ?? '')) {
      // `1.` 这样的写法；但 `a[0].x` 里的点属于成员访问，不吞掉
      i += 1;
    }
    if (text[i] === 'e' || text[i] === 'E') {
      let j = i + 1;
      if (text[j] === '+' || text[j] === '-') j += 1;
      if (/[0-9]/.test(text[j] ?? '')) {
        i = j;
        while (i < text.length && /[0-9]/.test(text[i])) i += 1;
      }
    }
  }
  const bodyEnd = i;
  let suffix = '';
  const suffixChars = isHex ? /[uUlL]/ : /[uUlLfF]/;
  while (i < text.length && suffixChars.test(text[i])) {
    suffix += text[i];
    i += 1;
  }
  const body = text.slice(start, bodyEnd);
  if (body === '' || body === '.') fail(file, line, '无法识别的数字字面量', '请检查数字格式。');
  const hasDot = body.includes('.');
  const hasExponent = !isHex && /[eE]/.test(body);
  const isFloat = hasDot || hasExponent || suffix.toLowerCase().includes('f');
  let value: number;
  if (isHex && !isFloat) {
    value = parseInt(body.slice(2), 16);
  } else if (isFloat) {
    value = parseFloat(body);
  } else if (/^0[0-7]+$/.test(body)) {
    value = parseInt(body, 8);
  } else {
    value = Number(body);
  }
  if (!Number.isFinite(value)) fail(file, line, '数字字面量超出范围', '请使用更小的字面量。');
  if (!isFloat) {
    try {
      const exact = isHex
        ? BigInt(`0x${body.slice(2)}`)
        : /^0[0-7]+$/.test(body)
          ? BigInt(`0o${body.slice(1)}`)
          : BigInt(body);
      const limit = 2n ** 53n;
      if (exact > limit || exact < -limit) {
        // 2^53 以上仍允许“可无损转成 Number”的整数值（例如 2^63），
        // 但 2^53+1 这类会被舍入的值必须明确拒绝。
        const number = Number(exact);
        if (!Number.isFinite(number) || BigInt(number) !== exact) {
          fail(file, line, '整数超出动画精确范围（2^53）', '请改用真实编译器运行，或改用较小的整数。');
        }
      }
      value = Number(exact);
    } catch (error) {
      if (error instanceof Error && error.message.includes('2^53')) throw error;
      fail(file, line, '整数超出动画精确范围（2^53）', '请改用真实编译器运行，或改用较小的整数。');
    }
  }
  return {
    token: {
      k: 'num',
      v: text.slice(start, i),
      file,
      line,
      num: value,
      isFloat,
      suffix: suffix.toLowerCase(),
    },
    end: i,
  };
}

/** 词法分析：解析失败抛出 CError */
export function tokenize(pp: PreprocessResult, entryFile: string): Token[] {
  const tokens: Token[] = [];
  let inBlockComment = false;
  let lastFile = entryFile;
  let lastLine = 1;

  for (let li = 0; li < pp.lines.length; li += 1) {
    const loc = pp.map[li] ?? { file: entryFile, line: li + 1 };
    lastFile = loc.file;
    lastLine = loc.line;
    const text = pp.lines[li];
    let i = 0;
    while (i < text.length) {
      if (inBlockComment) {
        const end = text.indexOf('*/', i);
        if (end < 0) {
          i = text.length;
          break;
        }
        inBlockComment = false;
        i = end + 2;
        continue;
      }
      const ch = text[i];
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f' || ch === '\v') {
        i += 1;
        continue;
      }
      if (ch === '/' && text[i + 1] === '/') break;
      if (ch === '/' && text[i + 1] === '*') {
        inBlockComment = true;
        i += 2;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < text.length && /[A-Za-z0-9_]/.test(text[j])) j += 1;
        tokens.push({ k: 'id', v: text.slice(i, j), file: loc.file, line: loc.line });
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(text[i + 1] ?? ''))) {
        const scanned = scanNumberAt(text, i, loc.file, loc.line);
        tokens.push(scanned.token);
        i = scanned.end;
        continue;
      }
      if (ch === '"') {
        let j = i + 1;
        let body = '';
        let closed = false;
        while (j < text.length) {
          if (text[j] === '\\') {
            body += text[j];
            j += 1;
            if (j < text.length) {
              body += text[j];
              j += 1;
            }
            continue;
          }
          if (text[j] === '"') {
            closed = true;
            j += 1;
            break;
          }
          body += text[j];
          j += 1;
        }
        if (!closed) fail(loc.file, loc.line, '字符串字面量缺少结束引号', '请检查双引号是否配对。');
        const bytes = decodeLiteralBody(body, loc.file, loc.line);
        tokens.push({
          k: 'str',
          // token.v 是「字节串」：每个字符的码点即一个 0–255 的字节
          v: bytes.map((byte) => String.fromCharCode(byte)).join(''),
          file: loc.file,
          line: loc.line,
        });
        i = j;
        continue;
      }
      if (ch === "'") {
        let j = i + 1;
        let body = '';
        let closed = false;
        while (j < text.length) {
          if (text[j] === '\\') {
            body += text[j];
            j += 1;
            if (j < text.length) {
              body += text[j];
              j += 1;
            }
            continue;
          }
          if (text[j] === "'") {
            closed = true;
            j += 1;
            break;
          }
          body += text[j];
          j += 1;
        }
        if (!closed) fail(loc.file, loc.line, '字符字面量缺少结束引号', "请检查单引号是否配对。");
        const bytes = decodeLiteralBody(body, loc.file, loc.line);
        if (bytes.length === 0) fail(loc.file, loc.line, '空字符字面量不合法', "例如 'a'。");
        if (bytes.length > 1) {
          fail(
            loc.file,
            loc.line,
            '暂不支持多字节字符常量或多字符字面量',
            "请使用 ASCII 单字符如 'a'；中文请使用字符串字面量。",
          );
        }
        tokens.push({
          k: 'char',
          v: String.fromCharCode(bytes[0]),
          num: bytes[0],
          file: loc.file,
          line: loc.line,
        });
        i = j;
        continue;
      }
      const three = text.slice(i, i + 3);
      if (PUNCT3.includes(three)) {
        tokens.push({ k: 'punct', v: three, file: loc.file, line: loc.line });
        i += 3;
        continue;
      }
      const two = text.slice(i, i + 2);
      if (PUNCT2.includes(two)) {
        tokens.push({ k: 'punct', v: two, file: loc.file, line: loc.line });
        i += 2;
        continue;
      }
      if (PUNCT1.includes(ch)) {
        tokens.push({ k: 'punct', v: ch, file: loc.file, line: loc.line });
        i += 1;
        continue;
      }
      fail(loc.file, loc.line, `无法识别的字符 "${ch}"`, '请检查源码是否属于受支持的 C/C++ 子集。');
    }
  }
  tokens.push({ k: 'eof', v: '', file: lastFile, line: lastLine });
  return tokens;
}
