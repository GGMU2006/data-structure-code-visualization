/**
 * Python 轻量语法检查：括号配对、字符串闭合、复合语句冒号后的缩进。
 * 不做完整语义分析；运行时错误仍由 CPython 追踪器报告。
 */

import type { EditorMarker } from './diagnostics';

interface Frame {
  char: '(' | '[' | '{';
  line: number;
  column: number;
}

function stripStringsAndComments(source: string): string {
  let out = '';
  let quote: '"' | "'" | '"""' | "'''" | null = null;
  let triple = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next3 = source.slice(index, index + 3);
    if (quote) {
      if (triple) {
        if (next3 === quote) {
          out += '   ';
          index += 2;
          quote = null;
          triple = false;
        } else {
          out += char === '\n' ? '\n' : ' ';
        }
      } else if (char === '\\') {
        out += ' ';
        if (source[index + 1] === '\n') out += '\n';
        index += 1;
      } else if (char === quote) {
        out += ' ';
        quote = null;
      } else {
        out += char === '\n' ? '\n' : ' ';
      }
      continue;
    }
    if (next3 === '"""' || next3 === "'''") {
      quote = next3 as '"""' | "'''";
      triple = true;
      out += '   ';
      index += 2;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      triple = false;
      out += ' ';
      continue;
    }
    if (char === '#') {
      while (index < source.length && source[index] !== '\n') {
        out += ' ';
        index += 1;
      }
      if (index < source.length) out += '\n';
      continue;
    }
    out += char;
  }
  return out;
}

const COMPOUND = /^\s*(if|elif|else|for|while|def|class|try|except|finally|with|match|case)\b/;

export function lintPython(source: string): EditorMarker[] {
  const markers: EditorMarker[] = [];
  const masked = stripStringsAndComments(source);
  const lines = source.split(/\r?\n/);
  const maskedLines = masked.split(/\r?\n/);

  const stack: Frame[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  for (let lineIndex = 0; lineIndex < maskedLines.length; lineIndex += 1) {
    const line = maskedLines[lineIndex];
    for (let column = 0; column < line.length; column += 1) {
      const char = line[column];
      if (char === '(' || char === '[' || char === '{') {
        stack.push({ char, line: lineIndex + 1, column: column + 1 });
      } else if (char === ')' || char === ']' || char === '}') {
        const frame = stack.pop();
        if (!frame) {
          markers.push({
            severity: 'error',
            line: lineIndex + 1,
            column: column + 1,
            message: `多余的右括号 ${char}`,
          });
        } else if (pairs[char] !== frame.char) {
          markers.push({
            severity: 'error',
            line: lineIndex + 1,
            column: column + 1,
            message: `括号不匹配：这里期待 ${frame.char} 的配对，却遇到 ${char}`,
          });
        }
      }
    }
  }
  for (const frame of stack.slice(0, 8)) {
    markers.push({
      severity: 'error',
      line: frame.line,
      column: frame.column,
      message: `括号 ${frame.char} 没有闭合`,
    });
  }

  let previousSignificant: { indent: number; line: number; text: string } | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    if (!raw.trim()) continue;
    const indent = raw.length - raw.trimStart().length;
    if (raw.includes('\t') && raw.startsWith(' ') && raw.trimStart() !== raw) {
      markers.push({ severity: 'warning', line: index + 1, message: '缩进混用了空格和 Tab，建议统一用 4 个空格' });
    }
    if (previousSignificant) {
      const expectedBlock = previousSignificant.text.trimEnd().endsWith(':');
      if (expectedBlock && indent <= previousSignificant.indent) {
        markers.push({
          severity: 'error',
          line: index + 1,
          message: '上一行以冒号结尾，这里需要缩进一个代码块',
        });
      }
    }
    if (COMPOUND.test(raw) && !raw.trimEnd().endsWith(':') && !raw.trimEnd().endsWith('\\')) {
      const isInline = /\b(if|elif|else|for|while|with|def|class|try|except|finally)\b.*:/.test(raw);
      if (!isInline && !raw.trimEnd().endsWith(',')) {
        markers.push({
          severity: 'warning',
          line: index + 1,
          message: '复合语句通常以冒号结尾',
        });
      }
    }
    previousSignificant = { indent, line: index + 1, text: raw };
  }

  return markers.slice(0, 20);
}
