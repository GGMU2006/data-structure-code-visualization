/**
 * C++ 子集的 iostream 语法糖：把常见 `cout << ...` / `cin >> ...` 语句
 * 翻译成内部 builtin 调用，行号保持不变（每行仍然是一行），因此动画与断点不受影响。
 *
 * 只处理单行语句；多行链式写法、setw/hex 等 manipulator 不在支持范围。
 */

const COUT = '__codeverse_cout';
const CIN = '__codeverse_cin';

function findStatementParts(line: string): { code: string; comment: string } {
  let quote: '"' | "'" | null = null;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '/' && line[index + 1] === '/') {
      return { code: line.slice(0, index), comment: line.slice(index) };
    }
  }
  return { code: line, comment: '' };
}

function splitTopLevel(expr: string, operator: '<<' | '>>'): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let index = 0; index < expr.length; index += 1) {
    const char = expr[index];
    if (quote) {
      current += char;
      if (char === '\\') {
        current += expr[index + 1] ?? '';
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    else if (char === ')' || char === ']' || char === '}') depth = Math.max(0, depth - 1);
    if (depth === 0 && expr.slice(index, index + 2) === operator) {
      parts.push(current);
      current = '';
      index += 1;
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

function collectArrayNames(source: string): Set<string> {
  const names = new Set<string>();
  const regex = /\b(?:int|char|double|float|long|short|bool|unsigned|signed)\s+([A-Za-z_]\w*)\s*\[/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(source))) names.add(match[1]);
  // `char a[..], b[..];` 这类一条声明多个数组
  for (const declaration of source.matchAll(/\b(?:int|char|double|float|long|short|bool|unsigned|signed)\s+([^;]+);/g)) {
    for (const part of declaration[1].split(',')) {
      const name = /^\s*([A-Za-z_]\w*)\s*\[/.exec(part);
      if (name) names.add(name[1]);
    }
  }
  return names;
}

function transformCout(expr: string, arrays: Set<string>): string {
  let precision: string | null = null;
  const args = splitTopLevel(expr, '<<')
    .filter((arg) => {
      // 动画不模拟流格式状态；提取 setprecision(n)，其余 manipulator 直接丢弃。
      const precisionMatch = /^(?:std::)?setprecision\s*\(\s*(\d+)\s*\)$/.exec(arg);
      if (precisionMatch) {
        precision = precisionMatch[1];
        return false;
      }
      if (/^(?:std::)?(?:fixed|scientific|left|right|boolalpha|showpoint|noshowpoint|hex|dec|oct)$/.test(arg)) return false;
      if (/^(?:std::)?set(?:w|fill)\s*\(/.test(arg)) return false;
      return true;
    })
    .map((arg) => {
      if (arg === 'endl' || arg === 'std::endl') return '"\\n"';
      if (arg === 'flush' || arg === 'std::flush') return '""';
      return arg;
    });
  void arrays;
  if (precision !== null) return `${COUT}_precision(${precision}, ${args.join(', ')});`;
  return `${COUT}(${args.join(', ')});`;
}

function transformCin(expr: string, arrays: Set<string>): string {
  const args = splitTopLevel(expr, '>>').map((arg) => {
    // 数组名本身会退化为指针，直接传；其它左值取地址
    if (/^[A-Za-z_]\w*$/.test(arg) && arrays.has(arg)) return arg;
    if (arg.startsWith('&') || arg.startsWith('*')) return arg;
    if (/^[A-Za-z_]\w*$/.test(arg) || /\]$/.test(arg)) return `&${arg}`;
    return `&(${arg})`;
  });
  return `${CIN}(${args.join(', ')});`;
}

function findTopLevelSemicolon(text: string, from: number): number {
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let index = from; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    else if (char === ')' || char === ']' || char === '}') depth = Math.max(0, depth - 1);
    else if (char === ';' && depth === 0) return index;
  }
  return -1;
}

export function transformCppStreams(source: string): string {
  const arrays = collectArrayNames(source);
  const lines = source.split(/\r?\n/);
  const output = lines.map((line) => {
    const { code, comment } = findStatementParts(line);
    if (/^\s*using\s+namespace\s+std\s*;?\s*$/.test(code)) return comment ? ` ${comment}` : '';

    const cleaned = code.replace(/\bstd::/g, '');
    let rebuilt = cleaned !== code ? `${cleaned}${comment ? ` ${comment}` : ''}` : line;
    // 允许 `if (...) cout << ...;` / `for (...) cout << ...;`，也允许一行两条流语句。
    for (let guard = 0; guard < 8; guard += 1) {
      const streamMatch = /\b(cout|cin)\s*(<<|>>)/.exec(rebuilt);
      if (!streamMatch) break;
      const [, stream, operator] = streamMatch;
      if (stream === 'cout' && operator === '>>') break;
      if (stream === 'cin' && operator === '<<') break;
      const afterOperator = streamMatch.index + streamMatch[0].length;
      const semicolon = findTopLevelSemicolon(rebuilt, afterOperator);
      if (semicolon < 0) break;
      const prefix = rebuilt.slice(0, streamMatch.index);
      const expr = rebuilt.slice(afterOperator, semicolon);
      const suffix = rebuilt.slice(semicolon + 1);
      const transformed = stream === 'cout' ? transformCout(expr, arrays) : transformCin(expr, arrays);
      rebuilt = `${prefix}${transformed}${suffix}`;
    }
    return rebuilt;
  });
  return output.join('\n');
}
