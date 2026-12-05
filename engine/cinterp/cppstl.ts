/**
 * 把常见的 C++ string / vector 写法降级成教学子集能解释的字符数组 / 数组。
 * 目标不是完整实现 STL，而是让题库里最常见的“拼接、递归字符串、vector 排序”代码
 * 也能生成逐行动画；无法降级的代码会保留原样，由真实 g++ 路径兜底。
 */

import { maskCppLiterals } from '../../shared/cppLexical';

interface VectorInfo {
  name: string;
  type: string;
  size: string;
}

interface ContainerInfo {
  kind: 'stack' | 'queue' | 'pq' | 'set' | 'map' | 'umap' | 'list';
  name: string;
  type: string;
  keyType?: string;
  valueType?: string;
  min?: boolean;
}

function typeKind(type: string): 'int' | 'll' | 'double' | 'char' | 'str' {
  const t = type.replace(/\s+/g, ' ').trim();
  if (t === 'string') return 'str';
  if (t === 'long long') return 'll';
  if (t === 'double' || t === 'float') return 'double';
  if (t === 'char') return 'char';
  return 'int';
}

function protectLiterals(line: string, state: { block: boolean }, shared?: string[]): { text: string; restore: (value: string) => string } {
  const segments = shared ?? [];
  const mark = (value: string) => `\u0001${segments.push(value) - 1}\u0002`;
  let out = '';
  let i = 0;
  while (i < line.length) {
    if (state.block) {
      const end = line.indexOf('*/', i);
      if (end < 0) {
        out += mark(line.slice(i));
        i = line.length;
      } else {
        out += mark(line.slice(i, end + 2));
        i = end + 2;
        state.block = false;
      }
      continue;
    }
    if (line[i] === '/' && line[i + 1] === '/') {
      out += mark(line.slice(i));
      break;
    }
    if (line[i] === '/' && line[i + 1] === '*') {
      state.block = true;
      continue;
    }
    if (line[i] === '"' || line[i] === "'") {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') j += 2;
        else if (line[j] === quote) { j += 1; break; }
        else j += 1;
      }
      out += mark(line.slice(i, j));
      i = j;
      continue;
    }
    out += line[i];
    i += 1;
  }
  return { text: out, restore: (value) => value.replace(/\u0001(\d+)\u0002/g, (_all, index: string) => segments[Number(index)] ?? '') };
}

export function transformCppStl(source: string): string {
  return transformCppStlDetailed(source).source;
}

/**
 * 一次可追溯的降级记录：哪个声明被降级成什么逻辑类型，以及它的逻辑长度伴随变量。
 *
 * 这是「容器身份」的唯一来源：面板不得再用 `*_size` 变量名猜类型。
 * line 为 1-based 原始行号；降级保持行号不变，因此声明处与解析出的 VarDecl 可对齐。
 */
export interface CppStlConversion {
  line: number;
  /** 原 C++ 容器变量名 */
  name: string;
  /** 降级后的逻辑类型，如 vector<string> */
  logicalType: 'vector<string>';
  /** 与容器同一作用域的逻辑长度变量名（如 a_size） */
  sizeName: string;
}

export function transformCppStlDetailed(source: string): { source: string; conversions: CppStlConversion[] } {
  const conversions: CppStlConversion[] = [];
  const unchanged = () => ({ source, conversions: [] });
  const masked = maskCppLiterals(source);
  // class / template / string 传值参数需要完整 C++ 语义，交给真实 g++ 路径。
  if (/\bclass\s+[A-Za-z_]\w*|\btemplate\s*</.test(masked)) return unchanged();
  if (/\b(?:void|int|long long|double|float|char|bool|string)\s+[A-Za-z_]\w*\s*\([^)]*\bstring\s+[A-Za-z_]\w*\s*[,)]/.test(masked)) return unchanged();
  const stringVars = new Set<string>();
  for (const match of masked.matchAll(/\bstring\s*(?:&\s*)?([A-Za-z_]\w*)/g)) stringVars.add(match[1]);
  for (const match of masked.matchAll(/\bstring\s+([^;=()]+);/g)) {
    for (const name of match[1].split(',')) {
      const cleaned = name.replace(/&/g, '').trim();
      if (/^[A-Za-z_]\w*$/.test(cleaned)) stringVars.add(cleaned);
    }
  }

  const arrayStrings = new Set<string>();
  for (const match of masked.matchAll(/\bstring\s+([^;=()]+);/g)) {
    for (const name of match[1].split(',')) {
      const cleaned = name.replace(/&/g, '').trim();
      if (/^[A-Za-z_]\w*$/.test(cleaned)) arrayStrings.add(cleaned);
    }
  }
  for (const match of masked.matchAll(/\bstring\s+([A-Za-z_]\w*)\s*=/g)) {
    arrayStrings.add(match[1]);
  }
  const vectors: VectorInfo[] = [];
  for (const match of masked.matchAll(/\bvector\s*<\s*([^>]+)\s*>\s+([A-Za-z_]\w*)\s*(?:\(\s*([^,)]+)\s*\))?\s*;/g)) {
    vectors.push({ name: match[2], type: match[1].trim(), size: match[3]?.trim() ?? '0' });
  }
  const vectorNames = new Set(vectors.map((item) => item.name));

  const containers: ContainerInfo[] = [];
  for (const match of masked.matchAll(/\b(?:std::)?(stack|queue|priority_queue|set|list)\s*<\s*([^,>]+)\s*(?:,[^>]*)?>\s+([A-Za-z_]\w*)\s*;/g)) {
    if (match[1] === 'set' && match[2].trim() === 'string') {
      containers.push({ kind: 'set', name: match[3], type: 'string' });
      continue;
    }
    if (match[2].trim() === 'string') continue;
    containers.push({
      kind: match[1] === 'priority_queue' ? 'pq' : (match[1] as ContainerInfo['kind']),
      name: match[3],
      type: match[2].trim(),
    });
  }
  for (const match of masked.matchAll(/\bpriority_queue\s*<\s*([^,>]+)\s*,[^;]*?greater\s*<[^>]*>\s*>\s+([A-Za-z_]\w*)\s*;/g)) {
    containers.push({ kind: 'pq', name: match[2], type: match[1].trim(), min: true });
  }
  for (const match of masked.matchAll(/\b(?:std::)?(map|unordered_map)\s*<\s*([^,>]+)\s*,\s*([^>]+)\s*>\s+([A-Za-z_]\w*)\s*;/g)) {
    containers.push({
      kind: match[1] === 'map' ? 'map' : 'umap',
      name: match[4],
      type: match[2].trim(),
      keyType: match[2].trim(),
      valueType: match[3].trim(),
    });
  }
  const setNames = new Set(containers.filter((item) => item.kind === 'set').map((item) => item.name));
  const listNames = new Set(containers.filter((item) => item.kind === 'list').map((item) => item.name));
  const stringSetNames = new Set(containers.filter((item) => item.kind === 'set' && item.type === 'string').map((item) => item.name));
  const stringRefVars = new Set<string>();

  let rangeIndex = 0;
  let sortIndex = 0;
  let workingSource = source;
  // 先屏蔽字符串/注释，避免引用 range-for 的变量替换改动字面量。
  const preSegments: string[] = [];
  const preState = { block: false };
  const maskedSource = source
    .split(/\r?\n/)
    .map((line) => protectLiterals(line, preState, preSegments).text)
    .join('\n');
  const maskedForRefs = maskedSource.replace(
    /for\s*\(\s*(int|long long|double|float|char)\s*&\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*\{([\s\S]*?)\}/g,
    (_all, type: string, variable: string, vector: string, body: string) => {
      if (!vectorNames.has(vector) && !setNames.has(vector) && !listNames.has(vector)) return _all;
      rangeIndex += 1;
      const index = `__cv_i_${rangeIndex}`;
      const replaced = body.replace(new RegExp(`\\b${variable}\\b`, 'g'), `${vector}[${index}]`);
      return `for (int ${index} = 0; ${index} < ${vector}_size; ++${index}) { ${replaced} }`;
    },
  );
  workingSource = maskedForRefs.replace(/\u0001(\d+)\u0002/g, (_all, index: string) => preSegments[Number(index)] ?? '');

  const commentState = { block: false };
  const lines = workingSource.split(/\r?\n/);
  const output = lines.map((line, lineIndex) => {
    const protectedLine = protectLiterals(line, commentState);
    let text = protectedLine.text;
    if (/^\s*ios\s*::\s*sync_with_stdio\s*\(/.test(text)) return '';
    if (/^\s*cin\s*\.\s*tie\s*\(/.test(text)) return '';

    // 课程涉及的基础 STL 容器
    for (const container of containers) {
      const { name, kind } = container;
      const type = container.type;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      if (kind === 'map' || kind === 'umap') {
        const keyType = container.keyType ?? 'int';
        const valueType = container.valueType ?? 'int';
        if (valueType === 'string') continue;
        const keyStorage = keyType === 'string' ? `char ${name}_key[8192]` : `${keyType} ${name}_key[128]`;
        text = text.replace(
          new RegExp(`\\b(?:std::)?(?:map|unordered_map)\\s*<\\s*${keyType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*,\\s*${valueType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*>\\s+${escaped}\\s*;`, 'g'),
          `${keyStorage}; ${valueType} ${name}_val[128]; int ${name}_size = 0;`,
        );
        const indexFn = keyType === 'string' ? '__cv_map_index_str' : '__cv_map_index_int';
        const countFn = keyType === 'string' ? '__cv_map_count_str' : '__cv_map_count_int';
        const eraseFn = keyType === 'string' ? '__cv_map_erase_str' : '__cv_map_erase_int';
        text = text.replace(new RegExp(`\\b${escaped}\\s*\\[([^\\]]+)\\]`, 'g'), `${name}_val[${indexFn}(${name}_key, ${name}_val, &${name}_size, $1)]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.count\\s*\\(([^;]+)\\)`, 'g'), `${countFn}(${name}_key, ${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.erase\\s*\\(([^;]+)\\)`, 'g'), `${eraseFn}(${name}_key, &${name}_size, $1, ${name}_val)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${name}_size`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_size == 0)`);
        continue;
      }

      if (kind === 'list') {
        text = text.replace(
          new RegExp(`\\b(?:std::)?list\\s*<\\s*${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*>\\s+${escaped}\\s*;`, 'g'),
          `${type} ${name}[256]; int ${name}_size = 0;`,
        );
        text = text.replace(new RegExp(`\\b${escaped}\\.push_back\\s*\\(([^;]+)\\)`, 'g'), `${name}[${name}_size++] = $1`);
        text = text.replace(new RegExp(`\\b${escaped}\\.push_front\\s*\\(([^;]+)\\)`, 'g'), `__cv_list_push_front(${name}, &${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.pop_back\\s*\\(\\s*\\)`, 'g'), `--${name}_size`);
        text = text.replace(new RegExp(`\\b${escaped}\\.pop_front\\s*\\(\\s*\\)`, 'g'), `__cv_list_pop_front(${name}, &${name}_size)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.front\\s*\\(\\s*\\)`, 'g'), `${name}[0]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.back\\s*\\(\\s*\\)`, 'g'), `${name}[${name}_size - 1]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${name}_size`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_size == 0)`);
        continue;
      }

      const isStringSet = kind === 'set' && type === 'string';
      const declaration =
        kind === 'set' && isStringSet
          ? new RegExp(`\\b(?:std::)?set\\s*<\\s*string\\s*>\\s+${escaped}\\s*;`)
          : container.min
            ? new RegExp(`\\b(?:std::)?priority_queue\\s*<\\s*${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*,[^;]*?greater\\s*<[^>]*>\\s*>\\s+${escaped}\\s*;`)
            : new RegExp(
                `\\b(?:std::)?(?:stack|queue|priority_queue|set)\\s*<\\s*${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:,[^>]*)?>\\s+${escaped}\\s*;`,
              );
      const storage =
        kind === 'stack'
          ? `${type} ${name}[256]; int ${name}_top = 0;`
          : kind === 'queue'
            ? `${type} ${name}[256]; int ${name}_head = 0; int ${name}_tail = 0;`
            : isStringSet
              ? `char ${name}[8192]; int ${name}_size = 0;`
              : `${type} ${name}[256]; int ${name}_size = 0;`;
      text = text.replace(declaration, storage);

      if (kind === 'stack') {
        text = text.replace(new RegExp(`\\b${escaped}\\.push\\s*\\(([^;]+)\\)`, 'g'), `${name}[${name}_top++] = $1`);
        text = text.replace(new RegExp(`\\b${escaped}\\.pop\\s*\\(\\s*\\)`, 'g'), `--${name}_top`);
        text = text.replace(new RegExp(`\\b${escaped}\\.top\\s*\\(\\s*\\)`, 'g'), `${name}[${name}_top - 1]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${name}_top`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_top == 0)`);
      } else if (kind === 'queue') {
        text = text.replace(new RegExp(`\\b${escaped}\\.push\\s*\\(([^;]+)\\)`, 'g'), `${name}[${name}_tail++] = $1`);
        text = text.replace(new RegExp(`\\b${escaped}\\.pop\\s*\\(\\s*\\)`, 'g'), `++${name}_head`);
        text = text.replace(new RegExp(`\\b${escaped}\\.front\\s*\\(\\s*\\)`, 'g'), `${name}[${name}_head]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.back\\s*\\(\\s*\\)`, 'g'), `${name}[${name}_tail - 1]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `(${name}_tail - ${name}_head)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_head == ${name}_tail)`);
      } else if (kind === 'pq') {
        const minArg = container.min ? ', 1' : '';
        text = text.replace(new RegExp(`\\b${escaped}\\.push\\s*\\(([^;]+)\\)`, 'g'), `__cv_pq_push(${name}, &${name}_size, $1${minArg})`);
        text = text.replace(new RegExp(`\\b${escaped}\\.pop\\s*\\(\\s*\\)`, 'g'), `__cv_pq_pop(${name}, &${name}_size${minArg})`);
        text = text.replace(new RegExp(`\\b${escaped}\\.top\\s*\\(\\s*\\)`, 'g'), `${name}[0]`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${name}_size`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_size == 0)`);
      } else if (isStringSet) {
        text = text.replace(new RegExp(`\\b${escaped}\\.insert\\s*\\(([^;]+)\\)`, 'g'), `__cv_set_insert_str(${name}, &${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.erase\\s*\\(([^;]+)\\)`, 'g'), `__cv_set_erase_str(${name}, &${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.count\\s*\\(([^;]+)\\)`, 'g'), `__cv_set_count_str(${name}, ${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${name}_size`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_size == 0)`);
      } else {
        text = text.replace(new RegExp(`\\b${escaped}\\.insert\\s*\\(([^;]+)\\)`, 'g'), `__cv_set_insert(${name}, &${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.erase\\s*\\(([^;]+)\\)`, 'g'), `__cv_set_erase(${name}, &${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.count\\s*\\(([^;]+)\\)`, 'g'), `__cv_set_count(${name}, ${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${name}_size`);
        text = text.replace(new RegExp(`\\b${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${name}_size == 0)`);
      }
    }

    // vector 声明：固定容量数组 + 逻辑长度
    for (const vector of vectors) {
      const escaped = vector.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const declaration = new RegExp(
        `\\b(?:std::)?vector\\s*<\\s*${vector.type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*>\\s+${escaped}\\s*(?:\\(\\s*([^,)]+)\\s*\\))?\\s*;`,
      );
      text = text.replace(declaration, (_all, sizeArg: string | undefined) => {
        const size = sizeArg?.trim() ?? '0';
        if (typeKind(vector.type) === 'str') {
          conversions.push({
            line: lineIndex + 1,
            name: vector.name,
            logicalType: 'vector<string>',
            sizeName: `${vector.name}_size`,
          });
          return `char ${vector.name}[128][64]; int ${vector.name}_size = ${size};`;
        }
        return `${vector.type} ${vector.name}[256]; int ${vector.name}_size = ${size};`;
      });
    }

    // vector 成员函数
    for (const vector of vectors) {
      const n = vector.name;
      const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const kind = typeKind(vector.type);
      text = text.replace(
        new RegExp(`${escaped}\\.push_back\\s*\\(([^;]+)\\)`, 'g'),
        kind === 'str' ? `__cv_vec_push_str(${n}, &${n}_size, $1)` : `${n}[${n}_size++] = $1`,
      );
      text = text.replace(new RegExp(`${escaped}\\.pop_back\\s*\\(\\s*\\)`, 'g'), `--${n}_size`);
      text = text.replace(new RegExp(`${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${n}_size`);
      text = text.replace(new RegExp(`${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${n}_size == 0)`);
      text = text.replace(new RegExp(`${escaped}\\.back\\s*\\(\\s*\\)`, 'g'), `${n}[${n}_size - 1]`);
      text = text.replace(new RegExp(`${escaped}\\.clear\\s*\\(\\s*\\)`, 'g'), `${n}_size = 0`);
      text = text.replace(
        new RegExp(`${escaped}\\.resize\\s*\\(([^;]+)\\)`, 'g'),
        kind === 'str' ? `${n}_size = $1` : `__cv_resize_${kind}(${n}, &${n}_size, $1)`,
      );
      text = text.replace(
        new RegExp(`sort\\s*\\(\\s*${escaped}\\.begin\\s*\\(\\s*\\)\\s*,\\s*${escaped}\\.end\\s*\\(\\s*\\)(?:\\s*,\\s*([A-Za-z_]\\w*))?\\s*\\)\\s*;`, 'g'),
        (_all, comparator: string | undefined) => {
          if (kind === 'str') {
            sortIndex += 1;
            const i = `__cv_s_i_${sortIndex}`;
            const j = `__cv_s_j_${sortIndex}`;
            const condition = comparator
              ? `${comparator}(${n}[${j} + 1], ${n}[${j}])`
              : `strcmp(${n}[${j} + 1], ${n}[${j}]) < 0`;
            return `for (int ${i} = 0; ${i} < ${n}_size; ++${i}) { for (int ${j} = 0; ${j} + 1 < ${n}_size - ${i}; ++${j}) { if (${condition}) { char __cv_tmp_${sortIndex}[64]; strcpy(__cv_tmp_${sortIndex}, ${n}[${j}]); strcpy(${n}[${j}], ${n}[${j} + 1]); strcpy(${n}[${j} + 1], __cv_tmp_${sortIndex}); } } }`;
          }
          if (comparator) {
            sortIndex += 1;
            const i = `__cv_s_i_${sortIndex}`;
            const j = `__cv_s_j_${sortIndex}`;
            return `for (int ${i} = 0; ${i} < ${n}_size; ++${i}) { for (int ${j} = 0; ${j} + 1 < ${n}_size - ${i}; ++${j}) { if (${comparator}(${n}[${j} + 1], ${n}[${j}])) { ${vector.type} __cv_tmp_${sortIndex} = ${n}[${j}]; ${n}[${j}] = ${n}[${j} + 1]; ${n}[${j} + 1] = __cv_tmp_${sortIndex}; } } }`;
          }
          return `__cv_sort_${kind}(${n}, ${n}_size);`;
        },
      );
      text = text.replace(
        new RegExp(`reverse\\s*\\(\\s*${escaped}\\.begin\\s*\\(\\s*\\)\\s*,\\s*${escaped}\\.end\\s*\\(\\s*\\)\\s*\\)`, 'g'),
        `__cv_reverse_${kind}(${n}, ${n}_size)`,
      );
    }

    // 简单 for (T x : vector) -> 带下标的循环
    text = text.replace(
      /for\s*\(\s*(?:const\s+)?(long long|int|double|float|char|string)\s*(&?)\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*\{/g,
      (_all, type: string, ref: string, variable: string, vector: string) => {
        if (!vectorNames.has(vector) && !setNames.has(vector) && !listNames.has(vector)) return _all;
        rangeIndex += 1;
        const index = `__cv_i_${rangeIndex}`;
        const value = type === 'string' && stringSetNames.has(vector) ? `${vector} + ${index} * 64` : `${vector}[${index}]`;
        if (type === 'string') {
          stringVars.add(variable);
          arrayStrings.add(variable);
          if (ref) stringRefVars.add(variable);
        }
        const declaration = type === 'string'
          ? ref
            ? `char* ${variable} = ${value};`
            : `char ${variable}[256]; strcpy(${variable}, ${value});`
          : `${type} ${ref ? '&' : ''}${variable} = ${value};`;
        return `for (int ${index} = 0; ${index} < ${vector}_size; ++${index}) { ${declaration}`;
      },
    );
    // 无花括号的范围 for：for (int x : s) cout << x;
    text = text.replace(
      /for\s*\(\s*(?:const\s+)?(long long|int|double|float|char|string)\s*(&?)\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*([^{\n].*)$/g,
      (_all, type: string, ref: string, variable: string, vector: string, body: string) => {
        if (!vectorNames.has(vector) && !setNames.has(vector) && !listNames.has(vector)) return _all;
        rangeIndex += 1;
        const index = `__cv_i_${rangeIndex}`;
        const value = type === 'string' && stringSetNames.has(vector) ? `${vector} + ${index} * 64` : `${vector}[${index}]`;
        if (type === 'string') {
          stringVars.add(variable);
          arrayStrings.add(variable);
          if (ref) stringRefVars.add(variable);
        }
        const declaration = type === 'string'
          ? ref
            ? `char* ${variable} = ${value};`
            : `char ${variable}[256]; strcpy(${variable}, ${value});`
          : `${type} ${ref ? '&' : ''}${variable} = ${value};`;
        return `for (int ${index} = 0; ${index} < ${vector}_size; ++${index}) { ${declaration} ${body} }`;
      },
    );

    // string / char* 适配
    text = text.replace(/\bconst\s+string\s*&\s*([A-Za-z_]\w*)/g, 'const char* $1');
    text = text.replace(/\bstring\s*&\s*([A-Za-z_]\w*)/g, 'char* $1');
    text = text.replace(
      /\bstring\s+([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*;/g,
      'char $1[256], $2[256];',
    );
    text = text.replace(/\bstring\s+([A-Za-z_]\w*)\s*;/g, 'char $1[256];');
    text = text.replace(/\bstring\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g, 'char $1[256]; strcpy($1, $2);');
    text = text.replace(/\bstring\s+([A-Za-z_]\w*)\s*\(/g, 'char* $1(');
    text = text.replace(/\bstring\b/g, 'char*');

    // string b = a 已改为数组 + strcpy；再处理 b = a / b = expr。
    for (const name of stringVars) {
      if (arrayStrings.has(name)) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        text = text.replace(new RegExp(`(?<!\\* )(?<!\\*  )\\b${escaped}\\s*=(?!=)\\s*([^;]+);`, 'g'), stringRefVars.has(name) ? `__cv_assign_str_slot(${name}, $1);` : `strcpy(${name}, $1);`);
      }
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\breturn\\s+${escapedName}\\s*;`, 'g'), `return __cv_strdup(${name});`);
    }

    // 字符串成员函数
    for (const name of stringVars) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(
        new RegExp(`${escaped}\\.substr\\s*\\(([^;]*)\\)`, 'g'),
        `__cv_substr(${name}, $1)`,
      );
      text = text.replace(new RegExp(`${escaped}\\.(?:size|length)\\s*\\(\\s*\\)`, 'g'), `strlen(${name})`);
      text = text.replace(new RegExp(`${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(strlen(${name}) == 0)`);
      text = text.replace(new RegExp(`\\bswap\\s*\\(\\s*${escaped}\\s*,\\s*([A-Za-z_]\\w*)\\s*\\)\\s*;?`, 'g'), (_all, other: string) => {
        if (!stringVars.has(other)) return _all;
        return `{ char __cv_tmp[256]; strcpy(__cv_tmp, ${name}); strcpy(${name}, ${other}); strcpy(${other}, __cv_tmp); }`;
      });
    }

    // 只有非数组的字符串变量才需要显式读入（数组已被 cin 直接处理）
    for (const name of stringVars) {
      if (arrayStrings.has(name) && !stringRefVars.has(name)) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\bcin\\s*>>\\s*${escaped}\\b`, 'g'), `__cv_read_str(${name})`);
    }

    // 字符串拼接比较器：a+b > b+a 等价于 b+a < a+b。
    text = text.replace(/\b([A-Za-z_]\w*)\s*\+\s*([A-Za-z_]\w*)\s*>\s*\2\s*\+\s*\1\b/g, (all, left: string, right: string) =>
      stringVars.has(left) && stringVars.has(right) ? `__cv_concat_gt(${right}, ${left})` : all,
    );
    text = text.replace(/\b([A-Za-z_]\w*)\s*\+\s*([A-Za-z_]\w*)\s*<\s*\2\s*\+\s*\1\b/g, (all, left: string, right: string) =>
      stringVars.has(left) && stringVars.has(right) ? `__cv_concat_gt(${left}, ${right})` : all,
    );

    // 只有确认是字符串变量时才改比较 / 拼接
    const names = [...stringVars].filter((name) => name !== 'normalize');
    for (const left of names) {
      for (const right of names) {
        if (left === right) continue;
        const l = left.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const r = right.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        text = text.replace(
          new RegExp(`\\b${l}\\s*(==|!=|<=|>=|<|>)\\s*${r}\\b`, 'g'),
          `strcmp(${left}, ${right}) $1 0`,
        );
        text = text.replace(new RegExp(`\\b${l}\\s*\\+\\s*${r}\\b`, 'g'), `__cv_concat(${left}, ${right})`);
      }
    }

    return protectedLine.restore(text);
  });
  return { source: output.join('\n'), conversions };
}
