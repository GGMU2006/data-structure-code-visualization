/**
 * 保守 C++ 词法屏蔽：把字符串、字符、行注释、块注释替换为空格，保留换行/长度。
 * 只用于“源码特征判断/声明扫描”，不是完整词法器；真正的语义仍由引擎/编译器负责。
 */
export function maskCppLiterals(source: string): string {
  let out = '';
  let i = 0;
  let block = false;
  while (i < source.length) {
    if (block) {
      if (source[i] === '*' && source[i + 1] === '/') {
        out += '  ';
        i += 2;
        block = false;
      } else {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }
    if (source[i] === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') {
        out += ' ';
        i += 1;
      }
      continue;
    }
    if (source[i] === '/' && source[i + 1] === '*') {
      out += '  ';
      i += 2;
      block = true;
      continue;
    }
    if (source[i] === '"' || source[i] === "'") {
      const quote = source[i];
      out += ' ';
      i += 1;
      while (i < source.length) {
        if (source[i] === '\\') {
          out += source[i] === '\n' ? '\n' : ' ';
          if (i + 1 < source.length) out += source[i + 1] === '\n' ? '\n' : ' ';
          i += 2;
        } else if (source[i] === quote) {
          out += ' ';
          i += 1;
          break;
        } else {
          out += source[i] === '\n' ? '\n' : ' ';
          i += 1;
        }
      }
      continue;
    }
    out += source[i];
    i += 1;
  }
  return out;
}
