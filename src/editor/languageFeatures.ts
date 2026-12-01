/** Monaco 语言增强：C/C++/Python 关键字、内置函数与代码片段补全。 */

import type * as MonacoTypes from 'monaco-editor';

let registered = false;

const C_KEYWORDS = [
  'int',
  'char',
  'float',
  'double',
  'void',
  'long',
  'short',
  'unsigned',
  'signed',
  'const',
  'static',
  'struct',
  'typedef',
  'union',
  'enum',
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'default',
  'break',
  'continue',
  'return',
  'sizeof',
  'extern',
  'volatile',
  'inline',
];

const CPP_KEYWORDS = ['bool', 'true', 'false', 'nullptr', 'new', 'delete'];

const C_FUNCTIONS = [
  ['printf', 'int printf(const char *format, ...)', '格式化输出'],
  ['scanf', 'int scanf(const char *format, ...)', '格式化输入'],
  ['puts', 'int puts(const char *s)', '输出字符串并换行'],
  ['putchar', 'int putchar(int c)', '输出一个字符'],
  ['malloc', 'void *malloc(size_t size)', '分配堆内存'],
  ['calloc', 'void *calloc(size_t n, size_t size)', '分配并清零'],
  ['realloc', 'void *realloc(void *p, size_t size)', '调整堆内存'],
  ['free', 'void free(void *p)', '释放堆内存'],
  ['strlen', 'size_t strlen(const char *s)', '字符串长度'],
  ['strcmp', 'int strcmp(const char *a, const char *b)', '字符串比较'],
  ['strcpy', 'char *strcpy(char *dst, const char *src)', '字符串复制'],
  ['strncpy', 'char *strncpy(char *dst, const char *src, size_t n)', '复制 n 个字符'],
  ['memset', 'void *memset(void *p, int value, size_t n)', '按字节填充'],
  ['abs', 'int abs(int x)', '整数绝对值'],
  ['atoi', 'int atoi(const char *s)', '字符串转整数'],
  ['srand', 'void srand(unsigned seed)', '设置随机种子'],
  ['rand', 'int rand(void)', '伪随机数'],
];

const PY_KEYWORDS = [
  'and',
  'as',
  'assert',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
  'True',
  'False',
  'None',
];

const PY_BUILTINS = [
  'print',
  'input',
  'len',
  'range',
  'enumerate',
  'zip',
  'int',
  'float',
  'str',
  'list',
  'dict',
  'set',
  'tuple',
  'sorted',
  'reversed',
  'sum',
  'min',
  'max',
  'abs',
  'round',
  'ord',
  'chr',
  'type',
  'isinstance',
  'open',
];

interface Snippet {
  label: string;
  detail: string;
  body: string;
}

const C_SNIPPETS: Snippet[] = [
  {
    label: 'main',
    detail: 'C 程序入口',
    body: 'int main() {\n\t$0\n\treturn 0;\n}',
  },
  {
    label: 'fori',
    detail: 'for (int i = 0; i < n; i++)',
    body: 'for (int i = 0; i < ${1:n}; i++) {\n\t$0\n}',
  },
  {
    label: 'forj',
    detail: '二维循环',
    body: 'for (int i = 0; i < ${1:n}; i++) {\n\tfor (int j = 0; j < ${2:m}; j++) {\n\t\t$0\n\t}\n}',
  },
  {
    label: 'while',
    detail: 'while 循环',
    body: 'while (${1:condition}) {\n\t$0\n}',
  },
  {
    label: 'ifelse',
    detail: 'if / else',
    body: 'if (${1:condition}) {\n\t$2\n} else {\n\t$0\n}',
  },
  {
    label: 'struct',
    detail: '结构体定义',
    body: 'typedef struct ${1:Node} {\n\tint ${2:data};\n\tstruct ${1:Node} *${3:next};\n} ${1:Node};',
  },
  {
    label: 'printf-int',
    detail: '输出整数',
    body: 'printf("%d\\n", ${1:value});',
  },
  {
    label: 'scanf-int',
    detail: '读入整数',
    body: 'scanf("%d", &${1:value});',
  },
  {
    label: 'swap',
    detail: '交换两个整数',
    body: 'int tmp = ${1:a};\n${1:a} = ${2:b};\n${2:b} = tmp;',
  },
];

const CPP_SNIPPETS: Snippet[] = [
  ...C_SNIPPETS,
  {
    label: 'new-array',
    detail: 'C++ new[] / delete[]',
    body: 'int *${1:arr} = new int[${2:n}];\n$0\ndelete[] ${1:arr};',
  },
  {
    label: 'new-object',
    detail: 'C++ new / delete',
    body: 'int *${1:p} = new int(${2:0});\n$0\ndelete ${1:p};',
  },
];

const PY_SNIPPETS: Snippet[] = [
  {
    label: 'main',
    detail: 'Python 主函数入口',
    body: 'def main():\n\t$0\n\n\nif __name__ == "__main__":\n\tmain()',
  },
  {
    label: 'for-range',
    detail: 'for i in range(n)',
    body: 'for i in range(${1:n}):\n\t$0',
  },
  {
    label: 'for-enumerate',
    detail: '带下标的遍历',
    body: 'for i, value in enumerate(${1:values}):\n\t$0',
  },
  {
    label: 'def',
    detail: '函数定义',
    body: 'def ${1:name}(${2:args}):\n\t$0',
  },
  {
    label: 'if',
    detail: 'if / else',
    body: 'if ${1:condition}:\n\t$2\nelse:\n\t$0',
  },
  {
    label: 'list-comp',
    detail: '列表推导式',
    body: '${1:result} = [${2:expr} for ${3:item} in ${4:items}]',
  },
  {
    label: 'dp-table',
    detail: '二维 DP 表初始化',
    body: 'dp = [[0] * (${1:m} + 1) for _ in range(${2:n} + 1)]',
  },
  {
    label: 'print',
    detail: '输出',
    body: 'print(${1:value})',
  },
  {
    label: 'input',
    detail: '读入一行',
    body: '${1:value} = input()',
  },
];

function rangeFor(model: MonacoTypes.editor.ITextModel, position: MonacoTypes.Position) {
  const word = model.getWordUntilPosition(position);
  return {
    startLineNumber: position.lineNumber,
    endLineNumber: position.lineNumber,
    startColumn: word.startColumn,
    endColumn: word.endColumn,
  };
}

function snippetItems(
  monaco: typeof MonacoTypes,
  range: MonacoTypes.IRange,
  snippets: Snippet[],
  kind: MonacoTypes.languages.CompletionItemKind,
): MonacoTypes.languages.CompletionItem[] {
  return snippets.map((snippet) => ({
    label: snippet.label,
    kind,
    detail: snippet.detail,
    insertText: snippet.body,
    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
    range,
  }));
}

function keywordItems(
  monaco: typeof MonacoTypes,
  range: MonacoTypes.IRange,
  words: string[],
  kind: MonacoTypes.languages.CompletionItemKind,
): MonacoTypes.languages.CompletionItem[] {
  return words.map((word) => ({ label: word, kind, insertText: word, range }));
}

export function registerLanguageFeatures(monaco: typeof MonacoTypes): void {
  if (registered) return;
  registered = true;

  monaco.languages.registerCompletionItemProvider('cpp', {
    triggerCharacters: ['#', '.', '>', '<'],
    provideCompletionItems(model, position) {
      const range = rangeFor(model, position);
      const items: MonacoTypes.languages.CompletionItem[] = [
        ...keywordItems(monaco, range, C_KEYWORDS, monaco.languages.CompletionItemKind.Keyword),
        ...keywordItems(monaco, range, CPP_KEYWORDS, monaco.languages.CompletionItemKind.Keyword),
        ...C_FUNCTIONS.map(([name, signature, detail]) => ({
          label: name,
          kind: monaco.languages.CompletionItemKind.Function,
          detail,
          documentation: signature,
          insertText: name,
          range,
        })),
        ...snippetItems(monaco, range, C_SNIPPETS, monaco.languages.CompletionItemKind.Snippet),
        ...snippetItems(monaco, range, CPP_SNIPPETS, monaco.languages.CompletionItemKind.Snippet),
        ...['include <stdio.h>', 'include <stdlib.h>', 'include <string.h>', 'include <math.h>', 'define '].map(
          (directive) => {
            const beforeIsHash =
              position.column > 1 &&
              model.getValueInRange({
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: position.column - 1,
                endColumn: position.column,
              }) === '#';
            return {
              label: `#${directive}`,
              kind: monaco.languages.CompletionItemKind.Module,
              detail: '预处理指令',
              insertText: beforeIsHash ? directive : `#${directive}`,
              range,
            };
          },
        ),
        ...['int', 'char', 'float', 'double', 'void'].map((type) => ({
          label: type,
          kind: monaco.languages.CompletionItemKind.TypeParameter,
          detail: '类型',
          insertText: type,
          range,
        })),
      ];
      return { suggestions: items };
    },
  });

  monaco.languages.registerCompletionItemProvider('python', {
    triggerCharacters: ['.'],
    provideCompletionItems(model, position) {
      const range = rangeFor(model, position);
      return {
        suggestions: [
          ...keywordItems(monaco, range, PY_KEYWORDS, monaco.languages.CompletionItemKind.Keyword),
          ...PY_BUILTINS.map((name) => ({
            label: name,
            kind: monaco.languages.CompletionItemKind.Function,
            detail: '内置函数',
            insertText: name,
            range,
          })),
          ...snippetItems(monaco, range, PY_SNIPPETS, monaco.languages.CompletionItemKind.Snippet),
        ],
      };
    },
  });
}
