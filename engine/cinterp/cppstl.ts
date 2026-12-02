/**
 * 把常见的 C++ string / vector 写法降级成教学子集能解释的字符数组 / 数组。
 * 目标不是完整实现 STL，而是让题库里最常见的“拼接、递归字符串、vector 排序”代码
 * 也能生成逐行动画；无法降级的代码会保留原样，由真实 g++ 路径兜底。
 */

interface VectorInfo {
  name: string;
  type: string;
  size: string;
}

interface ContainerInfo {
  kind: 'stack' | 'queue' | 'pq' | 'set';
  name: string;
  type: string;
}

function typeKind(type: string): 'int' | 'll' | 'double' | 'char' | 'str' {
  const t = type.replace(/\s+/g, ' ').trim();
  if (t === 'string') return 'str';
  if (t === 'long long') return 'll';
  if (t === 'double' || t === 'float') return 'double';
  if (t === 'char') return 'char';
  return 'int';
}

export function transformCppStl(source: string): string {
  // class / template 需要更完整的类型系统，交给真实 g++ 路径。
  if (/\bclass\s+[A-Za-z_]\w*|\btemplate\s*</.test(source)) return source;
  const stringVars = new Set<string>();
  for (const match of source.matchAll(/\bstring\s*(?:&\s*)?([A-Za-z_]\w*)/g)) stringVars.add(match[1]);
  for (const match of source.matchAll(/\bstring\s+([^;=()]+);/g)) {
    for (const name of match[1].split(',')) {
      const cleaned = name.replace(/&/g, '').trim();
      if (/^[A-Za-z_]\w*$/.test(cleaned)) stringVars.add(cleaned);
    }
  }

  const arrayStrings = new Set<string>();
  for (const match of source.matchAll(/\bstring\s+([^;=()]+);/g)) {
    for (const name of match[1].split(',')) {
      const cleaned = name.replace(/&/g, '').trim();
      if (/^[A-Za-z_]\w*$/.test(cleaned)) arrayStrings.add(cleaned);
    }
  }
  const vectors: VectorInfo[] = [];
  for (const match of source.matchAll(/\bvector\s*<\s*([^>]+)\s*>\s+([A-Za-z_]\w*)\s*(?:\(\s*([^,)]+)\s*\))?\s*;/g)) {
    vectors.push({ name: match[2], type: match[1].trim(), size: match[3]?.trim() ?? '0' });
  }
  const vectorNames = new Set(vectors.map((item) => item.name));

  const containers: ContainerInfo[] = [];
  for (const match of source.matchAll(/\b(?:std::)?(stack|queue|priority_queue|set)\s*<\s*([^,>]+)\s*(?:,[^>]*)?>\s+([A-Za-z_]\w*)\s*;/g)) {
    if (match[2].trim() === 'string') continue;
    containers.push({
      kind: match[1] === 'priority_queue' ? 'pq' : (match[1] as ContainerInfo['kind']),
      name: match[3],
      type: match[2].trim(),
    });
  }
  const setNames = new Set(containers.filter((item) => item.kind === 'set').map((item) => item.name));

  let rangeIndex = 0;
  const lines = source.split(/\r?\n/);
  const output = lines.map((line) => {
    let text = line;
    if (/^\s*ios\s*::\s*sync_with_stdio\s*\(/.test(text)) return '';
    if (/^\s*cin\s*\.\s*tie\s*\(/.test(text)) return '';

    // 课程涉及的基础 STL 容器
    for (const container of containers) {
      const { name, type, kind } = container;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const declaration = new RegExp(
        `\\b(?:std::)?(?:stack|queue|priority_queue|set)\\s*<\\s*${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:,[^>]*)?>\\s+${escaped}\\s*;`,
      );
      const storage =
        kind === 'stack'
          ? `${type} ${name}[10005]; int ${name}_top = 0;`
          : kind === 'queue'
            ? `${type} ${name}[10005]; int ${name}_head = 0; int ${name}_tail = 0;`
            : `${type} ${name}[10005]; int ${name}_size = 0;`;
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
        text = text.replace(new RegExp(`\\b${escaped}\\.push\\s*\\(([^;]+)\\)`, 'g'), `__cv_pq_push(${name}, &${name}_size, $1)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.pop\\s*\\(\\s*\\)`, 'g'), `__cv_pq_pop(${name}, &${name}_size)`);
        text = text.replace(new RegExp(`\\b${escaped}\\.top\\s*\\(\\s*\\)`, 'g'), `${name}[0]`);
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
          return `char ${vector.name}[1005][1005]; int ${vector.name}_size = ${size};`;
        }
        return `${vector.type} ${vector.name}[100005]; int ${vector.name}_size = ${size};`;
      });
    }

    // vector 成员函数
    for (const vector of vectors) {
      const n = vector.name;
      const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`${escaped}\\.push_back\\s*\\(([^;]+)\\)`, 'g'), `${n}[${n}_size++] = $1`);
      text = text.replace(new RegExp(`${escaped}\\.pop_back\\s*\\(\\s*\\)`, 'g'), `--${n}_size`);
      text = text.replace(new RegExp(`${escaped}\\.size\\s*\\(\\s*\\)`, 'g'), `${n}_size`);
      text = text.replace(new RegExp(`${escaped}\\.empty\\s*\\(\\s*\\)`, 'g'), `(${n}_size == 0)`);
      text = text.replace(new RegExp(`${escaped}\\.back\\s*\\(\\s*\\)`, 'g'), `${n}[${n}_size - 1]`);
      text = text.replace(new RegExp(`${escaped}\\.clear\\s*\\(\\s*\\)`, 'g'), `${n}_size = 0`);
      text = text.replace(new RegExp(`${escaped}\\.resize\\s*\\(([^;]+)\\)`, 'g'), `${n}_size = $1`);
      const kind = typeKind(vector.type);
      text = text.replace(
        new RegExp(`sort\\s*\\(\\s*${escaped}\\.begin\\s*\\(\\s*\\)\\s*,\\s*${escaped}\\.end\\s*\\(\\s*\\)(?:\\s*,\\s*[A-Za-z_]\\w*)?\\s*\\)\\s*;`, 'g'),
        kind === 'str'
          ? `for (int __cv_s_i = 0; __cv_s_i < ${n}_size; ++__cv_s_i) { for (int __cv_s_j = 0; __cv_s_j + 1 < ${n}_size - __cv_s_i; ++__cv_s_j) { if (__cv_concat_gt(${n}[__cv_s_j], ${n}[__cv_s_j + 1])) { char __cv_tmp[1005]; strcpy(__cv_tmp, ${n}[__cv_s_j]); strcpy(${n}[__cv_s_j], ${n}[__cv_s_j + 1]); strcpy(${n}[__cv_s_j + 1], __cv_tmp); } } }`
          : `__cv_sort_${kind}(${n}, ${n}_size);`,
      );
      text = text.replace(
        new RegExp(`reverse\\s*\\(\\s*${escaped}\\.begin\\s*\\(\\s*\\)\\s*,\\s*${escaped}\\.end\\s*\\(\\s*\\)\\s*\\)`, 'g'),
        `__cv_reverse_${kind}(${n}, ${n}_size)`,
      );
    }

    // 简单 for (T x : vector) -> 带下标的循环
    text = text.replace(
      /for\s*\(\s*(?:const\s+)?(long long|int|double|float|char|string)\s*&?\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*\{/,
      (_all, type: string, variable: string, vector: string) => {
        if (!vectorNames.has(vector) && !setNames.has(vector)) return _all;
        rangeIndex += 1;
        const index = `__cv_i_${rangeIndex}`;
        const declarator = type === 'string' ? 'char*' : type;
        return `for (int ${index} = 0; ${index} < ${vector}_size; ++${index}) { ${declarator} ${variable} = ${vector}[${index}];`;
      },
    );
    // 无花括号的范围 for：for (int x : s) cout << x;
    text = text.replace(
      /for\s*\(\s*(?:const\s+)?(long long|int|double|float|char|string)\s*&?\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*([^{\n].*)$/,
      (_all, type: string, variable: string, vector: string, body: string) => {
        if (!vectorNames.has(vector) && !setNames.has(vector)) return _all;
        rangeIndex += 1;
        const index = `__cv_i_${rangeIndex}`;
        const declarator = type === 'string' ? 'char*' : type;
        return `for (int ${index} = 0; ${index} < ${vector}_size; ++${index}) { ${declarator} ${variable} = ${vector}[${index}]; ${body} }`;
      },
    );

    // string / char* 适配
    text = text.replace(/\bconst\s+string\s*&\s*([A-Za-z_]\w*)/g, 'const char* $1');
    text = text.replace(/\bstring\s*&\s*([A-Za-z_]\w*)/g, 'char* $1');
    text = text.replace(
      /\bstring\s+([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*;/g,
      'char $1[100005], $2[100005];',
    );
    text = text.replace(/\bstring\s+([A-Za-z_]\w*)\s*;/g, 'char $1[100005];');
    text = text.replace(/\bstring\s+([A-Za-z_]\w*)\s*=/g, 'char* $1 =');
    text = text.replace(/\bstring\s+([A-Za-z_]\w*)\s*\(/g, 'char* $1(');
    text = text.replace(/\bstring\b/g, 'char*');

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
        return `{ char* __cv_tmp = ${name}; ${name} = ${other}; ${other} = __cv_tmp; }`;
      });
    }

    // 只有非数组的字符串变量才需要显式读入（数组已被 cin 直接处理）
    for (const name of stringVars) {
      if (arrayStrings.has(name)) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\bcin\\s*>>\\s*${escaped}\\b`, 'g'), `__cv_read_str(${name})`);
    }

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

    return text;
  });
  return output.join('\n');
}
