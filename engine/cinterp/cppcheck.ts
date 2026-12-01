/** C++ 子集能力边界检查：遇到 STL/iostream 时给出明确、可操作的中文提示。 */

import type { CErrorInfo } from './errors';

interface CppFile {
  id: string;
  path: string;
  source: string;
}

const UNSUPPORTED: Array<{ pattern: RegExp; feature: string; hint: string }> = [
  {
    pattern: /\bstd::(?:cout|cin|cerr|clog|endl)\b/,
    feature: 'iostream 流式输入输出（std::cout / std::cin）',
    hint: 'C++ 子集没有流对象，请改用 printf / scanf；包含 <iostream> 本身不会报错，但不要使用 cout/cin。',
  },
  {
    pattern: /\b(?:std::)?(?:vector|string|map|set|unordered_map|unordered_set|queue|stack|deque|pair|tuple)\s*</,
    feature: 'STL 容器/模板',
    hint: '请改用 C 数组、结构体、malloc/free，或手写链表/栈/队列。',
  },
  {
    pattern: /\busing\s+namespace\s+std\s*;/,
    feature: 'using namespace std',
    hint: '请删除该行：子集没有命名空间，printf/scanf 直接可用。',
  },
  {
    pattern: /\bclass\s+[A-Za-z_]\w*/,
    feature: 'class',
    hint: '请用 struct + 普通函数模拟；子集不支持访问控制、构造/析构函数。',
  },
  {
    pattern: /\btemplate\s*</,
    feature: '模板 template',
    hint: '请写成具体类型的普通函数。',
  },
];

/** 把注释与字符串替换成空格，避免在注释里误报关键字。 */
function maskCommentsAndStrings(source: string): string {
  let out = '';
  let mode: 'code' | 'line' | 'block' | 'string' | 'char' = 'code';
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (mode === 'line') {
      if (char === '\n') {
        out += '\n';
        mode = 'code';
      } else {
        out += ' ';
      }
      continue;
    }
    if (mode === 'block') {
      if (char === '*' && next === '/') {
        out += '  ';
        index += 1;
        mode = 'code';
      } else {
        out += char === '\n' ? '\n' : ' ';
      }
      continue;
    }
    if (mode === 'string' || mode === 'char') {
      if (char === '\\') {
        out += '  ';
        index += 1;
      } else if ((mode === 'string' && char === '"') || (mode === 'char' && char === "'")) {
        out += ' ';
        mode = 'code';
      } else {
        out += char === '\n' ? '\n' : ' ';
      }
      continue;
    }
    if (char === '/' && next === '/') {
      out += '  ';
      index += 1;
      mode = 'line';
      continue;
    }
    if (char === '/' && next === '*') {
      out += '  ';
      index += 1;
      mode = 'block';
      continue;
    }
    if (char === '"') {
      out += ' ';
      mode = 'string';
      continue;
    }
    if (char === "'") {
      out += ' ';
      mode = 'char';
      continue;
    }
    out += char;
  }
  return out;
}

export function checkCppUnsupported(files: CppFile[]): CErrorInfo | null {
  for (const file of files) {
    const masked = maskCommentsAndStrings(file.source);
    const lines = masked.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      for (const rule of UNSUPPORTED) {
        if (!rule.pattern.test(lines[index])) continue;
        return {
          file: file.id,
          line: index + 1,
          message: `C++ 子集暂不支持 ${rule.feature}`,
          hint: `${rule.hint}（当前 C++ 子集支持：bool、new/delete、nullptr、// 注释、C 风格结构体与指针）`,
        };
      }
    }
  }
  return null;
}
