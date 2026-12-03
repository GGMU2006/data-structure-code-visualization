/**
 * 递归下降 C/C++ 子集解析器。
 *
 * 覆盖：类型说明符、struct/typedef/enum、声明符（多级指针 / 1–3 维数组 / 函数）、
 * 全部 C 表达式优先级、块作用域与常见控制流、C++ 的 new/delete/nullptr。
 * 超出冻结子集的语法会抛出带中文 hint 的 CError。
 */

import type {
  AssignOp,
  BinaryOp,
  CProgram,
  CType,
  EnumDef,
  EnumValue,
  Expr,
  FuncDef,
  FuncParam,
  Loc,
  RangeForStmt,
  ScalarKind,
  Stmt,
  StructDef,
  SwitchGroup,
  UnaryOp,
  VarDecl,
  VectorConstructExpr,
} from './ast';
import { arrayOf, ptrTo } from './ast';
import type { PreprocessResult, PpSourceFile } from './preprocess';
import { preprocess } from './preprocess';
import type { Token } from './lexer';
import { tokenize } from './lexer';
import { fail } from './errors';
import { typeName } from './values';

const STORAGE_WORDS = new Set(['typedef', 'static', 'extern', 'auto', 'register', 'inline']);
const QUALIFIER_WORDS = new Set(['const', 'volatile', 'restrict', '__restrict']);
const TYPE_WORDS = new Set([
  'void',
  'char',
  'short',
  'int',
  'long',
  'float',
  'double',
  'bool',
  '_Bool',
  'signed',
  'unsigned',
  'struct',
  'enum',
]);
const CXX_WORDS = new Set([
  'class',
  'template',
  'namespace',
  'using',
  'public',
  'private',
  'protected',
  'virtual',
  'operator',
  'friend',
  'typename',
  'catch',
  'throw',
  'try',
]);
const STL_WORDS = new Set([
  'std',
  'map',
  'set',
  'unordered_map',
  'unordered_set',
  'pair',
  'queue',
  'priority_queue',
  'stack',
  'deque',
  'list',
  'string',
  'iterator',
]);
const BUILDIN_TYPEDEFS: Array<[string, CType]> = [
  ['size_t', { kind: 'long', unsigned: true }],
  ['ssize_t', { kind: 'long' }],
  ['int8_t', { kind: 'char' }],
  ['uint8_t', { kind: 'char', unsigned: true }],
  ['int16_t', { kind: 'short' }],
  ['uint16_t', { kind: 'short', unsigned: true }],
  ['int32_t', { kind: 'int' }],
  ['uint32_t', { kind: 'int', unsigned: true }],
  ['int64_t', { kind: 'llong' }],
  ['uint64_t', { kind: 'llong', unsigned: true }],
  ['NULL', { kind: 'ptr', base: { kind: 'void' } }],
];

function vectorOf(base: CType, dims: number[] = []): CType {
  return { kind: 'vector', base, dims };
}

interface DeclSpecs {
  type: CType;
  storage: 'auto' | 'static' | 'extern' | 'typedef';
  hadType: boolean;
  autoType: boolean;
}

interface DeclaratorInfo {
  name: string;
  type: CType;
  loc: Loc;
  isRef?: boolean;
  func?: { params: FuncParam[]; variadic: boolean };
}

function addAlias(type: CType, alias: string): CType {
  return { ...type, alias };
}

class Parser {
  private pos = 0;

  private readonly structs = new Map<string, StructDef>();

  private readonly typedefs = new Map<string, CType>();

  private readonly enums = new Map<string, EnumDef>();

  private readonly enumConstants = new Map<string, number>();

  private readonly tagTypes = new Map<string, CType>();

  private readonly functions: FuncDef[] = [];

  private readonly globals: VarDecl[] = [];

  private readonly structList: StructDef[] = [];

  private readonly enumList: EnumDef[] = [];

  private anonCounter = 0;

  private readonly files: PpSourceFile[];

  constructor(
    private readonly tokens: Token[],
    files: PpSourceFile[],
    private readonly cpp = false,
  ) {
    this.files = files;
    for (const [name, type] of BUILDIN_TYPEDEFS) this.typedefs.set(name, type);
  }

  // ----- token 工具 --------------------------------------------------------

  private peek(offset = 0): Token {
    const index = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[index];
  }

  private next(): Token {
    const token = this.peek();
    if (token.k !== 'eof') this.pos += 1;
    return token;
  }

  private at(value: string): boolean {
    const token = this.peek();
    return (token.k === 'punct' || token.k === 'id') && token.v === value;
  }

  private eat(value: string): boolean {
    if (this.at(value)) {
      this.next();
      return true;
    }
    return false;
  }

  private expect(value: string): Token {
    if (!this.at(value)) {
      const token = this.peek();
      fail(token.file, token.line, `语法错误：期望 "${value}"，实际是 "${token.v || '文件结束'}"`, '请检查括号、分号或关键字是否匹配。');
    }
    return this.next();
  }

  private expectIdent(what = '标识符'): Token {
    const token = this.peek();
    if (token.k !== 'id') {
      fail(token.file, token.line, `语法错误：期望${what}，实际是 "${token.v || '文件结束'}"`, '请检查声明或表达式。');
    }
    return this.next();
  }

  private loc(token: Token): Loc {
    return { file: token.file, line: token.line };
  }

  private errorAt(message: string, hint?: string, token: Token = this.peek()): never {
    fail(token.file, token.line, message, hint);
  }

  private isKeyword(token: Token, word: string): boolean {
    return token.k === 'id' && token.v === word;
  }

  private isCxxKeyword(token: Token): boolean {
    return token.k === 'id' && CXX_WORDS.has(token.v);
  }

  private checkStlUsage(token: Token): void {
    if (token.k !== 'id' || !STL_WORDS.has(token.v)) return;
    const next = this.peek(1);
    // std::vector 由受限 vector 解析器接管；其余 std::/STL 仍明确拒绝。
    if (token.v === 'std' && next.v === '::' && this.peek(2).v === 'vector') return;
    let looksLikeTemplate = false;
    if (next.v === '<') {
      const second = this.peek(2);
      const third = this.peek(3);
      looksLikeTemplate =
        second.k === 'id' && (third.v === '>' || third.v === ',' || third.v === '<' || third.v === '>>');
    }
    if (next.v === '::' || looksLikeTemplate) {
      this.errorAt(
        `暂不支持 C++ STL（${token.v}）`,
        '本引擎只支持 C 子集与 C++ 的 new/delete/nullptr/bool，以及受限的 vector<int>。',
      );
    }
  }

  /** 模板上下文中把 >> 拆成两个 >，不改变普通右移表达式。 */
  private consumeTemplateClose(): void {
    const token = this.peek();
    if (token.v === '>>') {
      this.tokens.splice(this.pos, 1, { ...token, v: '>' }, { ...token, v: '>' });
    }
    this.expect('>');
  }

  /** 只接受 vector<int> / vector<vector<int>>。 */
  private parseVectorType(): CType {
    this.expect('vector');
    this.expect('<');
    let element: CType;
    if (this.isKeyword(this.peek(), 'int')) {
      this.next();
      element = { kind: 'int' };
    } else if (this.isKeyword(this.peek(), 'vector')) {
      element = this.parseVectorType();
      this.consumeTemplateClose();
      return vectorOf(element, [0, 0]);
    } else {
      this.errorAt(
        '当前动画只支持 vector<int> 与 vector<vector<int>>',
        'vector<long long>/double/string 暂走真实编译或旧兼容路径。',
      );
    }
    this.consumeTemplateClose();
    return vectorOf(element);
  }

  // ----- 入口 --------------------------------------------------------------

  parseProgram(): CProgram {
    while (this.peek().k !== 'eof') {
      if (this.eat(';')) continue;
      const token = this.peek();
      if (token.k === 'id' && token.v === 'using') {
        this.next();
        if (!this.isKeyword(this.peek(), 'namespace')) {
          this.errorAt('当前只支持 using namespace std;', '请直接使用 std::vector 或去掉 using。');
        }
        this.next();
        this.expectIdent('命名空间名');
        this.expect(';');
        continue;
      }
      this.checkStlUsage(token);
      if (token.k === 'punct' && token.v === '#') {
        this.errorAt('预处理指令没有被处理', '请检查 # 指令是否写在行首。');
      }
      if (this.isCxxKeyword(token)) {
        this.errorAt(
          `暂不支持 C++ 的 ${token.v} 语法`,
          '本引擎只支持 C 子集与 C++ 的 new/delete/nullptr/bool，不支持类、模板、命名空间与 STL。',
        );
      }
      if (token.k !== 'id') {
        this.errorAt(`语法错误：无法识别的顶层内容 "${token.v}"`, '请检查是否有多余的符号。');
      }
      this.parseExternalDecl();
    }
    return {
      kind: 'cprogram',
      files: this.files.map((f) => ({ id: f.id, path: f.path })),
      functions: this.functions,
      globals: this.globals,
      structs: this.structList,
      enums: this.enumList,
    };
  }

  // ----- 声明说明符 --------------------------------------------------------

  private parseDeclSpecs(): DeclSpecs {
    let storage: DeclSpecs['storage'] = 'auto';
    let unsignedFlag = false;
    let signedFlag = false;
    let shortFlag = false;
    let longCount = 0;
    let baseKind: ScalarKind | null = null;
    let custom: CType | null = null;
    let sawAny = false;
    let isConst = false;
    let autoType = false;

    for (;;) {
      const token = this.peek();
      if (token.k !== 'id') break;
      const word = token.v;
      if (STORAGE_WORDS.has(word)) {
        sawAny = true;
        if (word === 'auto') autoType = true;
        if (word !== 'inline') storage = word as DeclSpecs['storage'];
        this.next();
        continue;
      }
      if (QUALIFIER_WORDS.has(word)) {
        sawAny = true;
        isConst = isConst || word === 'const';
        this.next();
        continue;
      }
      if (word === 'unsigned') {
        sawAny = true;
        unsignedFlag = true;
        this.next();
        continue;
      }
      if (word === 'signed') {
        sawAny = true;
        signedFlag = true;
        this.next();
        continue;
      }
      if (word === 'short') {
        sawAny = true;
        shortFlag = true;
        this.next();
        continue;
      }
      if (word === 'long') {
        sawAny = true;
        longCount += 1;
        this.next();
        continue;
      }
      if (word === 'void' || word === 'char' || word === 'int' || word === 'float' || word === 'double' || word === 'bool' || word === '_Bool') {
        sawAny = true;
        baseKind = word === '_Bool' ? 'bool' : (word as ScalarKind);
        this.next();
        continue;
      }
      if (word === 'struct') {
        sawAny = true;
        custom = this.parseStructType();
        continue;
      }
      if (word === 'enum') {
        sawAny = true;
        custom = this.parseEnumType();
        continue;
      }
      if (word === 'union') {
        this.errorAt('暂不支持 union 类型', '请改用 struct 表达共享字段。');
      }
      if (word === 'std' && this.peek(1).v === '::' && this.peek(2).v === 'vector') {
        sawAny = true;
        this.next();
        this.next();
        custom = this.parseVectorType();
        continue;
      }
      if (word === 'vector') {
        sawAny = true;
        custom = this.parseVectorType();
        continue;
      }
      if (STL_WORDS.has(word)) {
        const next = this.peek(1);
        if (next.v === '::' || next.v === '<') {
          this.errorAt(
            `暂不支持 C++ STL（${word}）`,
            '本引擎只支持 C 子集与 C++ 的 new/delete/nullptr/bool；请用数组/手写结构代替 STL 容器。',
          );
        }
      }
      if (word === 'class' || word === 'template' || word === 'typename') {
        this.errorAt(
          `暂不支持 C++ 的 ${word} 语法`,
          '本引擎只支持 C 子集与 C++ 的 new/delete/nullptr/bool，不支持类、模板与 STL。',
        );
      }
      // typedef / 结构体标签名
      const alias = this.typedefs.get(word);
      if (alias && baseKind === null && custom === null && longCount === 0 && !shortFlag && !unsignedFlag && !signedFlag) {
        sawAny = true;
        custom = alias;
        this.next();
        continue;
      }
      const tag = this.tagTypes.get(word);
      if (tag && baseKind === null && custom === null && longCount === 0 && !shortFlag && !unsignedFlag && !signedFlag) {
        sawAny = true;
        custom = tag;
        this.next();
        continue;
      }
      break;
    }

    if (!sawAny) {
      const token = this.peek();
      fail(token.file, token.line, `缺少类型说明符（出现在 "${token.v || '文件结束'}" 前）`, '例如 int / char / struct Node。');
    }

    let type: CType;
    if (custom) {
      type = { ...custom };
    } else {
      let kind: ScalarKind;
      if (baseKind === 'void') kind = 'void';
      else if (baseKind === 'char') kind = 'char';
      else if (baseKind === 'float') kind = 'float';
      else if (baseKind === 'double') kind = 'double';
      else if (baseKind === 'bool') kind = 'bool';
      else if (shortFlag) kind = 'short';
      else if (longCount >= 2) kind = 'llong';
      else if (longCount === 1) kind = 'long';
      else kind = baseKind ?? 'int';
      type = { kind };
      if (unsignedFlag && kind !== 'float' && kind !== 'double' && kind !== 'void') type.unsigned = true;
      if (signedFlag) type.unsigned = false;
    }
    if (isConst) type = { ...type, isConst: true };
    return { type, storage, hadType: true, autoType };
  }

  private parseStructType(): CType {
    const start = this.expect('struct');
    let name = '';
    if (this.peek().k === 'id') name = this.next().v;
    if (this.eat('{')) {
      if (!name) {
        this.anonCounter += 1;
        name = `__anon_struct_${this.anonCounter}`;
      }
      let def = this.structs.get(name);
      if (def && def.fields.length > 0) {
        this.errorAt(`结构体 ${name} 被重复定义`, '请合并重复定义。', start);
      }
      if (!def) {
        def = { name, fields: [] };
        this.structs.set(name, def);
        this.structList.push(def);
      }
      // 先登记标签名，结构体内部才能写 `Node *next`
      if (!this.tagTypes.has(name)) {
        this.tagTypes.set(name, { kind: 'struct', structName: name, struct: def });
      }
      while (!this.at('}')) {
        if (this.peek().k === 'eof') this.errorAt('结构体定义缺少右花括号', '请检查 { 与 } 是否配对。', start);
        if (this.eat(';')) continue;
        const token = this.peek();
        if (token.k === 'id' && (token.v === 'class' || token.v === 'template')) {
          this.errorAt('暂不支持 C++ 类/模板作为结构体成员', '请改用普通 struct。');
        }
        const fieldSpecs = this.parseDeclSpecs();
        if (fieldSpecs.storage === 'typedef') {
          this.errorAt('结构体成员不能使用 typedef', '请把 typedef 写在结构体外部。');
        }
        if (this.eat(';')) continue;
        for (;;) {
          const field = this.parseDeclarator(fieldSpecs.type, false);
          if (this.at(':')) {
            this.errorAt('暂不支持位域', '请用普通整数成员加掩码操作代替。');
          }
          if (this.at('(')) {
            this.errorAt('暂不支持结构体成员函数', '请使用普通函数 + struct 参数。');
          }
          if (field.name) {
            if (def.fields.some((f) => f.name === field.name)) {
              this.errorAt(`结构体 ${name} 的成员 ${field.name} 重复`, '请检查成员名。');
            }
            def.fields.push({ name: field.name, type: field.type });
          }
          if (this.eat(',')) continue;
          break;
        }
        this.expect(';');
      }
      this.expect('}');
      let type: CType = { kind: 'struct', structName: name, struct: def };
      if (!this.tagTypes.has(name)) this.tagTypes.set(name, type);
      // C++ 允许直接使用 struct 标签名；C 里通常靠 typedef，这里两者都接受
      return type;
    }
    if (!name) {
      this.errorAt('struct 缺少标签名或定义体', '例如 struct Node { ... };');
    }
    const existing = this.structs.get(name);
    if (existing) {
      let type: CType = { kind: 'struct', structName: name, struct: existing };
      return type;
    }
    const forward: StructDef = { name, fields: [] };
    this.structs.set(name, forward);
    this.structList.push(forward);
    let type: CType = { kind: 'struct', structName: name, struct: forward };
    this.tagTypes.set(name, type);
    return type;
  }

  private parseEnumType(): CType {
    const start = this.expect('enum');
    let name = '';
    if (this.peek().k === 'id') name = this.next().v;
    if (this.eat('{')) {
      if (!name) {
        this.anonCounter += 1;
        name = `__anon_enum_${this.anonCounter}`;
      }
      const def: EnumDef = { name, values: [] };
      let nextValue = 0;
      while (!this.at('}')) {
        const idToken = this.expectIdent('枚举常量名');
        let value = nextValue;
        if (this.eat('=')) {
          const expr = this.parseConditional();
          value = this.evalConstInt(expr);
        }
        const item: EnumValue = { name: idToken.v, value };
        def.values.push(item);
        this.enumConstants.set(idToken.v, value);
        nextValue = value + 1;
        if (this.eat(',')) continue;
        break;
      }
      this.expect('}');
      this.enums.set(name, def);
      this.enumList.push(def);
      return { kind: 'enum', structName: name, enumDef: def };
    }
    if (!name) this.errorAt('enum 缺少标签名或定义体', '例如 enum Color { RED, GREEN };', start);
    const existing = this.enums.get(name);
    if (existing) return { kind: 'enum', structName: name, enumDef: existing };
    const def: EnumDef = { name, values: [] };
    this.enums.set(name, def);
    this.enumList.push(def);
    return { kind: 'enum', structName: name, enumDef: def };
  }

  // ----- 声明符 ------------------------------------------------------------

  private isDeclStart(): boolean {
    const token = this.peek();
    if (token.k !== 'id') return false;
    if (token.v === 'vector') return true;
    if (token.v === 'std' && this.peek(1).v === '::' && this.peek(2).v === 'vector') return true;
    if (TYPE_WORDS.has(token.v) || STORAGE_WORDS.has(token.v) || QUALIFIER_WORDS.has(token.v)) return true;
    return this.typedefs.has(token.v) || this.tagTypes.has(token.v);
  }

  private isTypeStartAt(offset: number): boolean {
    const token = this.peek(offset);
    if (token.k !== 'id') return false;
    if (token.v === 'vector' || token.v === 'auto') return true;
    if (token.v === 'std' && this.peek(offset + 1).v === '::' && this.peek(offset + 2).v === 'vector') return true;
    if (TYPE_WORDS.has(token.v) || QUALIFIER_WORDS.has(token.v)) return true;
    return this.typedefs.has(token.v) || this.tagTypes.has(token.v);
  }

  private parsePointerStars(): number {
    let count = 0;
    for (;;) {
      if (this.at('*')) {
        this.next();
        count += 1;
        while (this.peek().k === 'id' && QUALIFIER_WORDS.has(this.peek().v)) this.next();
        continue;
      }
      if (this.at('&')) {
        this.errorAt('暂不支持 C++ 引用声明', '请改用指针（*）并显式取地址。');
      }
      break;
    }
    return count;
  }

  private parseDeclarator(base: CType, allowAbstract: boolean): DeclaratorInfo {
    const startToken = this.peek();
    let isRef = false;
    if (this.at('&')) {
      this.next();
      isRef = true;
    }
    const stars = this.parsePointerStars();
    if (this.at('(')) {
      const after = this.peek(1);
      if (after.k === 'punct' && after.v === '*') {
        this.errorAt('暂不支持函数指针或指向数组的复杂声明', '请改用普通函数与指针参数。');
      }
      this.errorAt('暂不支持带括号的复杂声明符', '请把指针与数组声明拆开写。');
    }
    let name = '';
    if (this.peek().k === 'id') {
      name = this.next().v;
    } else if (!allowAbstract) {
      const token = this.peek();
      fail(token.file, token.line, `语法错误：期望声明名，实际是 "${token.v || '文件结束'}"`, '请检查变量/函数声明。');
    }
    let type = base;
    for (let i = 0; i < stars; i += 1) type = ptrTo(type);

    let func: DeclaratorInfo['func'];
    // vector 名后的 (n, value) 是构造参数；只有形如 (类型...) 或 () 才按函数解析。
    const vectorFunction =
      base.kind === 'vector' &&
      this.at('(') &&
      (this.peek(1).v === ')' || this.isTypeStartAt(1));
    if (this.at('(') && (base.kind !== 'vector' || vectorFunction)) {
      const parsed = this.parseParams();
      func = { params: parsed.params, variadic: parsed.variadic };
    } else if (this.at('[')) {
      const dims: number[] = [];
      while (this.at('[')) {
        this.next();
        if (this.eat(']')) {
          dims.push(-1);
          continue;
        }
        const token = this.peek();
        const expr = this.parseConditional();
        let length: number;
        try {
          length = this.evalConstInt(expr);
        } catch {
          this.errorAt(
            '暂不支持变长数组（VLA）',
            '数组长度必须是常量表达式（数字、枚举或 #define 宏）。',
            token,
          );
        }
        if (length < 0) this.errorAt('数组长度不能为负数', '请检查数组维度。', token);
        dims.push(length);
        this.expect(']');
      }
      type = arrayOf(type, dims);
    }
    return { name, type, loc: this.loc(startToken), isRef, func };
  }

  private parseParams(): { params: FuncParam[]; variadic: boolean } {
    this.expect('(');
    const params: FuncParam[] = [];
    let variadic = false;
    if (this.eat(')')) return { params, variadic };
    // 单独的 void 表示无参数
    if (this.isKeyword(this.peek(), 'void') && this.peek(1).v === ')') {
      this.next();
      this.next();
      return { params, variadic };
    }
    for (;;) {
      if (this.at('...')) {
        this.next();
        variadic = true;
        break;
      }
      const specs = this.parseDeclSpecs();
      if (specs.storage !== 'auto') {
        this.errorAt('函数参数不能带存储类', '请去掉 static/typedef 等关键字。');
      }
      const decl = this.parseDeclarator(specs.type, true);
      let paramType = decl.type;
      // 数组参数退化为指针
      if (paramType.kind === 'array') {
        const dims = paramType.dims ?? [];
        const elem = dims.length > 1 ? arrayOf(paramType.base ?? { kind: 'int' }, dims.slice(1)) : (paramType.base ?? { kind: 'int' });
        paramType = ptrTo(elem);
      }
      if (paramType.kind === 'func') {
        this.errorAt('暂不支持函数指针参数', '请改用普通函数或枚举标记。');
      }
      if (decl.isRef && paramType.kind !== 'vector') {
        this.errorAt('暂不支持非 vector 引用参数', '当前只支持 vector<int>/vector<vector<int>> 引用参数。');
      }
      params.push({ name: decl.name || `arg${params.length}`, type: paramType, isRef: decl.isRef, ...this.loc(this.peek()) });
      if (this.eat(',')) continue;
      break;
    }
    this.expect(')');
    return { params, variadic };
  }

  private parseTypeName(allowArray = true): CType {
    const specs = this.parseDeclSpecs();
    if (specs.storage !== 'auto') this.errorAt('类型名中不能出现存储类关键字', '请检查 cast / sizeof / new 的写法。');
    let type = specs.type;
    const stars = this.parsePointerStars();
    for (let i = 0; i < stars; i += 1) type = ptrTo(type);
    if (allowArray && this.at('[')) {
      const dims: number[] = [];
      while (this.at('[')) {
        this.next();
        if (this.eat(']')) {
          dims.push(-1);
          continue;
        }
        const expr = this.parseConditional();
        dims.push(this.evalConstInt(expr));
        this.expect(']');
      }
      type = arrayOf(type, dims);
    }
    return type;
  }

  // ----- 顶层声明 ----------------------------------------------------------

  private parseExternalDecl(): void {
    const specs = this.parseDeclSpecs();
    if (this.eat(';')) {
      // struct Foo { ... }; / enum Color { ... }; 允许无声明符
      return;
    }
    const first = this.parseDeclarator(specs.type, false);
    if (first.func) {
      this.parseFunctionTail(specs, first);
      return;
    }
    this.parseVariableList(specs, first, true);
  }

  private registerFunction(fn: FuncDef): void {
    const previous = this.functions.filter((item) => item.name === fn.name);
    const signatureOf = (item: FuncDef): string =>
      item.params
        .map((param) => `${typeName(param.type)}${param.type.isConst ? ' const' : ''}${param.isRef ? '&' : ''}`)
        .join(',');
    const signature = signatureOf(fn);
    for (const item of previous) {
      if (signatureOf(item) !== signature) {
        fail(fn.file, fn.line, `暂不支持函数重载：${fn.name}`, '请给不同参数版本的函数使用不同名字。');
      }
      if (typeName(item.retType) !== typeName(fn.retType)) {
        fail(fn.file, fn.line, `函数 ${fn.name} 的返回类型与已有声明冲突`, '请保持声明与定义一致。');
      }
      if (item.body && fn.body) {
        fail(fn.file, fn.line, `函数 ${fn.name} 重复定义`, '请删除重复的函数定义。');
      }
    }
    this.functions.push(fn);
  }

  private parseFunctionTail(specs: DeclSpecs, first: DeclaratorInfo): void {
    if (first.isRef) {
      fail(first.loc.file, first.loc.line, '暂不支持函数返回引用', '请返回 vector 值，或通过引用参数写回调用者。');
    }
    if (specs.storage === 'typedef') {
      this.errorAt('typedef 不能定义函数', '请改用普通函数声明。');
    }
    if (this.at('{')) {
      if (first.func?.variadic) {
        this.errorAt('暂不支持可变参数的自定义函数', '只支持 printf/scanf 等内建可变参数函数。');
      }
      const loc = first.loc;
      const body = this.parseBlock();
      const params = first.func?.params ?? [];
      this.registerFunction({
        name: first.name,
        retType: first.type,
        params,
        variadic: first.func?.variadic ?? false,
        body,
        ...loc,
      });
      return;
    }
    // 原型
    const params = first.func?.params ?? [];
    this.registerFunction({
      name: first.name,
      retType: first.type,
      params,
      variadic: first.func?.variadic ?? false,
      body: null,
      ...first.loc,
    });
    while (this.eat(',')) {
      const more = this.parseDeclarator(specs.type, false);
      if (!more.func) {
        this.globals.push({ name: more.name, type: more.type, storage: 'global', ...more.loc });
        if (this.eat('=')) {
          this.errorAt('函数原型列表里不能初始化变量', '请把变量声明单独写出。');
        }
        continue;
      }
      if (more.func.variadic) {
        this.errorAt('暂不支持可变参数的自定义函数', '只支持 printf/scanf 等内建可变参数函数。');
      }
      this.registerFunction({
        name: more.name,
        retType: more.type,
        params: more.func.params,
        variadic: more.func.variadic,
        body: null,
        ...more.loc,
      });
    }
    this.expect(';');
  }

  private parseVariableList(specs: DeclSpecs, first: DeclaratorInfo, topLevel: boolean): void {
    if (specs.type.kind === 'void' && specs.storage !== 'typedef') {
      this.errorAt('不能声明 void 类型的变量', 'void 只能用于函数返回值或作为指针的基类型（void *）。');
    }
    const declarations: Array<{ decl: DeclaratorInfo; init?: Expr }> = [];
    let current = first;
    for (;;) {
      let init: Expr | undefined;
      if (current.type.kind === 'vector') init = this.parseVariableInitializer(current.type);
      else if (this.eat('=')) init = this.parseInitializer(current.type);
      const adjusted = this.inferArrayType(current, init);
      declarations.push({ decl: { ...current, type: adjusted }, init });
      if (!this.eat(',')) break;
      current = this.parseDeclarator(specs.type, false);
      if (current.func) this.errorAt('变量声明列表里不能混入函数', '请把函数原型单独写一行。');
    }
    this.expect(';');
    if (specs.storage === 'typedef') {
      for (const item of declarations) {
        if (!item.decl.name) this.errorAt('typedef 缺少名字', '例如 typedef int ElemType;');
        this.typedefs.set(item.decl.name, addAlias(item.decl.type, item.decl.name));
      }
      return;
    }
    for (const item of declarations) {
      const storage: VarDecl['storage'] = topLevel ? 'global' : specs.storage;
      this.globals.push({
        name: item.decl.name,
        type: item.decl.type,
        init: item.init,
        storage,
        isRef: item.decl.isRef,
        isAuto: specs.autoType,
        isConst: item.decl.type.isConst,
        ...item.decl.loc,
      });
    }
  }

  private inferArrayType(decl: DeclaratorInfo, init: Expr | undefined): CType {
    if (decl.type.kind !== 'array' || !init) return decl.type;
    const dims = decl.type.dims ?? [];
    if (dims.length === 0 || dims[0] >= 0) return decl.type;
    let length = -1;
    if (init.t === 'str') length = init.value.length + 1;
    else if (init.t === 'initList') length = init.items.length;
    if (length < 0) {
      this.errorAt('无法推断数组长度', '请显式写出数组长度，或使用字符串/初始化列表。');
    }
    return { ...decl.type, dims: [length, ...dims.slice(1)] };
  }

  private parseInitializer(type: CType): Expr {
    if (this.at('{')) {
      const token = this.next();
      const items: Expr[] = [];
      if (!this.at('}')) {
        for (;;) {
          if (this.at('.')) {
            this.errorAt('暂不支持指定初始化器（designated initializer）', '请按字段顺序使用 {a, b, c}。');
          }
          items.push(this.parseInitializer(type));
          if (this.eat(',')) {
            if (this.at('}')) break;
            continue;
          }
          break;
        }
      }
      this.expect('}');
      return { t: 'initList', items, ...this.loc(token) };
    }
    return this.parseAssignment();
  }

  private parseVectorArgs(type: CType, token: Token): VectorConstructExpr {
    this.expect('(');
    const args: Expr[] = [];
    if (!this.at(')')) {
      for (;;) {
        args.push(this.parseAssignment());
        if (this.eat(',')) continue;
        break;
      }
    }
    this.expect(')');
    return { t: 'vectorConstruct', type, args, ...this.loc(token) };
  }

  /** vector 变量初始化：区分 (n,value)、{...}、= {...}、= other。 */
  private parseVariableInitializer(type: CType): Expr | undefined {
    if (type.kind === 'vector') {
      if (this.at('(')) return this.parseVectorArgs(type, this.peek());
      if (this.at('{')) return this.parseInitializer(type);
      if (this.eat('=')) {
        if (this.at('{')) return this.parseInitializer(type);
        return this.parseAssignment();
      }
      return undefined;
    }
    if (this.eat('=')) return this.parseInitializer(type);
    return undefined;
  }

  // ----- 语句 --------------------------------------------------------------

  private parseBlock(): Stmt {
    const start = this.expect('{');
    const items: Stmt[] = [];
    while (!this.at('}')) {
      if (this.peek().k === 'eof') this.errorAt('代码块缺少右花括号', '请检查 { 与 } 是否配对。', start);
      items.push(this.parseStatement());
    }
    this.expect('}');
    return { t: 'block', items, ...this.loc(start) };
  }

  private parseStatement(): Stmt {
    const token = this.peek();
    if (token.k === 'punct' && token.v === '{') return this.parseBlock();
    if (token.k === 'id') {
      this.checkStlUsage(token);
      switch (token.v) {
        case 'if':
          return this.parseIf();
        case 'while':
          return this.parseWhile();
        case 'do':
          return this.parseDoWhile();
        case 'for':
          return this.parseFor();
        case 'switch':
          return this.parseSwitch();
        case 'break': {
          const start = this.next();
          this.expect(';');
          return { t: 'break', ...this.loc(start) };
        }
        case 'continue': {
          const start = this.next();
          this.expect(';');
          return { t: 'continue', ...this.loc(start) };
        }
        case 'return': {
          const start = this.next();
          let expr: Expr | undefined;
          if (!this.at(';')) expr = this.parseExpression();
          this.expect(';');
          return { t: 'return', expr, ...this.loc(start) };
        }
        case 'goto':
          this.errorAt('暂不支持 goto 语句', '请改用循环、break/continue 或函数调用组织控制流。');
          break;
        case 'case':
        case 'default':
          this.errorAt(`case/default 只能出现在 switch 内`, '请检查 switch 的花括号。');
          break;
        default:
          break;
      }
      if (this.isCxxKeyword(token)) {
        this.errorAt(
          `暂不支持 C++ 的 ${token.v} 语法`,
          '本引擎只支持 C 子集与 C++ 的 new/delete/nullptr/bool，不支持类、模板、命名空间与 STL。',
        );
      }
      if (this.isDeclStart()) {
        const decl = this.parseLocalDecl(true);
        return decl;
      }
      // 标签（identifier:）暂不支持
      if (this.peek(1).k === 'punct' && this.peek(1).v === ':') {
        this.errorAt('暂不支持 goto 标签', '请改用循环或函数。');
      }
    }
    const start = this.peek();
    const expr = this.parseExpression();
    this.expect(';');
    return { t: 'expr', expr, ...this.loc(start) };
  }

  private parseIf(): Stmt {
    const start = this.expect('if');
    this.expect('(');
    const cond = this.parseExpression();
    this.expect(')');
    const then = this.parseStatement();
    let otherwise: Stmt | undefined;
    if (this.isKeyword(this.peek(), 'else')) {
      this.next();
      otherwise = this.parseStatement();
    }
    return { t: 'if', cond, then, otherwise, ...this.loc(start) };
  }

  private parseWhile(): Stmt {
    const start = this.expect('while');
    this.expect('(');
    const cond = this.parseExpression();
    this.expect(')');
    const body = this.parseStatement();
    return { t: 'while', cond, body, ...this.loc(start) };
  }

  private parseDoWhile(): Stmt {
    const start = this.expect('do');
    const body = this.parseStatement();
    if (!this.isKeyword(this.peek(), 'while')) this.errorAt('do-while 语句缺少 while', '格式：do { ... } while (条件);');
    this.next();
    this.expect('(');
    const cond = this.parseExpression();
    this.expect(')');
    this.expect(';');
    return { t: 'do', body, cond, ...this.loc(start) };
  }

  private parseFor(): Stmt {
    const start = this.expect('for');
    this.expect('(');
    const saved = this.pos;
    const range = this.tryParseRangeHeader(start);
    if (range) return range;
    this.pos = saved;
    let init: Stmt | undefined;
    if (this.eat(';')) {
      init = undefined;
    } else if (this.isDeclStart()) {
      init = this.parseLocalDecl(true);
    } else {
      const initToken = this.peek();
      const expr = this.parseExpression();
      this.expect(';');
      init = { t: 'expr', expr, ...this.loc(initToken) };
    }
    let cond: Expr | undefined;
    if (!this.at(';')) cond = this.parseExpression();
    this.expect(';');
    let step: Expr | undefined;
    if (!this.at(')')) step = this.parseExpression();
    this.expect(')');
    const body = this.parseStatement();
    return { t: 'for', init, cond, step, body, ...this.loc(start) };
  }

  private tryParseRangeHeader(start: Token): RangeForStmt | null {
    if (!this.isDeclStart() && !this.isKeyword(this.peek(), 'auto')) return null;
    let specs: DeclSpecs;
    try {
      specs = this.parseDeclSpecs();
    } catch {
      return null;
    }
    const isRef = this.eat('&');
    if (this.peek().k !== 'id') return null;
    const nameToken = this.next();
    if (!this.at(':')) return null;
    this.next();
    const range = this.parseAssignment();
    this.expect(')');
    const body = this.parseStatement();
    const declType = specs.type.kind === 'vector' ? specs.type : { kind: 'int' as const };
    return {
      t: 'rangeFor',
      declType,
      declName: nameToken.v,
      isRef,
      isConst: Boolean(specs.type.isConst),
      range,
      body,
      ...this.loc(start),
    };
  }

  private parseSwitch(): Stmt {
    const start = this.expect('switch');
    this.expect('(');
    const disc = this.parseExpression();
    this.expect(')');
    this.expect('{');
    const groups: SwitchGroup[] = [];
    let current: SwitchGroup | null = null;
    const ensureGroup = (value: number | undefined, line: number): SwitchGroup => {
      const group: SwitchGroup = { value, line, stmts: [] };
      groups.push(group);
      return group;
    };
    while (!this.at('}')) {
      if (this.peek().k === 'eof') this.errorAt('switch 缺少右花括号', '请检查 { 与 } 是否配对。', start);
      if (this.isKeyword(this.peek(), 'case')) {
        const caseToken = this.next();
        const expr = this.parseConditional();
        if (this.at('...')) {
          this.errorAt('暂不支持 switch 的范围 case', '请为每个值写一个 case。');
        }
        const value = this.evalConstInt(expr);
        this.expect(':');
        current = ensureGroup(value, caseToken.line);
        continue;
      }
      if (this.isKeyword(this.peek(), 'default')) {
        const defaultToken = this.next();
        this.expect(':');
        current = ensureGroup(undefined, defaultToken.line);
        continue;
      }
      if (!current) {
        this.errorAt('switch 内只能先写 case/default 再写语句', '请检查 switch 结构。');
      }
      current.stmts.push(this.parseStatement());
    }
    this.expect('}');
    if (groups.length === 0) this.errorAt('switch 至少需要一个 case 或 default', '请补充分支。', start);
    return { t: 'switch', disc, groups, ...this.loc(start) };
  }

  private parseLocalDecl(consumeSemicolon: boolean): Stmt {
    const start = this.peek();
    const specs = this.parseDeclSpecs();
    if (specs.type.kind === 'void' && specs.storage !== 'typedef') {
      this.errorAt('不能声明 void 类型的局部变量', 'void 只能用于函数返回值或作为指针的基类型（void *）。');
    }    const decls: VarDecl[] = [];
    if (specs.storage === 'typedef') {
      for (;;) {
        const item = this.parseDeclarator(specs.type, false);
        if (!item.name) this.errorAt('typedef 缺少名字', '请检查 typedef 声明。');
        this.typedefs.set(item.name, addAlias(item.type, item.name));
        if (!this.eat(',')) break;
      }
      if (consumeSemicolon) this.expect(';');
      return { t: 'decl', decls: [], ...this.loc(start) };
    }
    if (this.at(';')) {
      if (specs.type.kind === 'struct' || specs.type.kind === 'enum') {
        // 允许在函数内只定义 struct/enum 标签而不声明变量
        this.next();
        return { t: 'decl', decls: [], ...this.loc(start) };
      }
      this.errorAt('声明缺少变量名', '例如 int x;');
    }
    for (;;) {
      const item = this.parseDeclarator(specs.type, false);
      let init: Expr | undefined;
      if (item.type.kind === 'vector') init = this.parseVariableInitializer(item.type);
      else if (this.eat('=')) init = this.parseInitializer(item.type);
      const type = this.inferArrayType(item, init);
      decls.push({
        name: item.name,
        type,
        init,
        storage: specs.storage,
        isRef: item.isRef,
        isAuto: specs.autoType,
        isConst: type.isConst,
        ...item.loc,
      });
      if (!this.eat(',')) break;
    }
    if (consumeSemicolon) this.expect(';');
    return { t: 'decl', decls, ...this.loc(start) };
  }

  // ----- 表达式 ------------------------------------------------------------

  parseExpression(): Expr {
    return this.parseComma();
  }

  private parseComma(): Expr {
    let left = this.parseAssignment();
    while (this.at(',')) {
      const token = this.next();
      const right = this.parseAssignment();
      left = { t: 'comma', left, right, ...this.loc(token) };
    }
    return left;
  }

  private parseAssignment(): Expr {
    if (this.at('{')) return this.parseInitializer({ kind: 'int' });
    const left = this.parseConditional();
    const token = this.peek();
    if (token.k === 'punct' && ['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '^=', '|='].includes(token.v)) {
      this.next();
      const value = this.parseAssignment();
      return { t: 'assign', op: token.v as AssignOp, target: left, value, ...this.loc(token) };
    }
    return left;
  }

  private parseConditional(): Expr {
    const cond = this.parseBinary(1);
    if (this.at('?')) {
      const token = this.next();
      const then = this.parseExpression();
      this.expect(':');
      const otherwise = this.parseConditional();
      return { t: 'cond', cond, then, otherwise, ...this.loc(token) };
    }
    return cond;
  }

  private binaryPrec(token: Token): { prec: number; op: BinaryOp } | null {
    if (token.k !== 'punct') return null;
    switch (token.v) {
      case '||':
        return { prec: 1, op: '||' };
      case '&&':
        return { prec: 2, op: '&&' };
      case '|':
        return { prec: 3, op: '|' };
      case '^':
        return { prec: 4, op: '^' };
      case '&':
        return { prec: 5, op: '&' };
      case '==':
        return { prec: 6, op: '==' };
      case '!=':
        return { prec: 6, op: '!=' };
      case '<':
        return { prec: 7, op: '<' };
      case '>':
        return { prec: 7, op: '>' };
      case '<=':
        return { prec: 7, op: '<=' };
      case '>=':
        return { prec: 7, op: '>=' };
      case '<<':
        return { prec: 8, op: '<<' };
      case '>>':
        return { prec: 8, op: '>>' };
      case '+':
        return { prec: 9, op: '+' };
      case '-':
        return { prec: 9, op: '-' };
      case '*':
        return { prec: 10, op: '*' };
      case '/':
        return { prec: 10, op: '/' };
      case '%':
        return { prec: 10, op: '%' };
      default:
        return null;
    }
  }

  private parseBinary(minPrec: number): Expr {
    let left = this.parseUnary();
    for (;;) {
      const info = this.binaryPrec(this.peek());
      if (!info || info.prec < minPrec) break;
      const token = this.next();
      const right = this.parseBinary(info.prec + 1);
      left = { t: 'binary', op: info.op, left, right, ...this.loc(token) };
    }
    return left;
  }

  private parseUnary(): Expr {
    const token = this.peek();
    if (token.k === 'punct') {
      if (token.v === '++' || token.v === '--') {
        this.next();
        const expr = this.parseUnary();
        return { t: 'unary', op: token.v === '++' ? 'pre++' : 'pre--', expr, ...this.loc(token) };
      }
      if (token.v === '+' || token.v === '-' || token.v === '!' || token.v === '~' || token.v === '*' || token.v === '&') {
        this.next();
        const expr = this.parseUnary();
        return { t: 'unary', op: token.v as UnaryOp, expr, ...this.loc(token) };
      }
      if (token.v === '(' && this.isTypeStartAt(1)) {
        const start = this.next();
        const type = this.parseTypeName();
        this.expect(')');
        const expr = this.parseUnary();
        return { t: 'cast', type, expr, ...this.loc(start) };
      }
    }
    if (token.k === 'id') {
      if (token.v === 'sizeof') {
        this.next();
        if (this.at('(') && this.isTypeStartAt(1)) {
          this.next();
          const type = this.parseTypeName();
          this.expect(')');
          return { t: 'sizeofType', type, ...this.loc(token) };
        }
        const expr = this.parseUnary();
        return { t: 'sizeofExpr', expr, ...this.loc(token) };
      }
      if (token.v === 'new') return this.parseNew();
      if (token.v === 'delete') return this.parseDelete();
    }
    return this.parsePostfix();
  }

  private parseNew(): Expr {
    const start = this.expect('new');
    if (this.at('(')) {
      this.errorAt('暂不支持 placement new', '请使用普通 new 或 malloc。');
    }
    const type = this.parseTypeName(false);
    let count: Expr | undefined;
    if (this.eat('[')) {
      count = this.parseExpression();
      this.expect(']');
    }
    const args: Expr[] = [];
    if (this.at('(')) {
      this.next();
      if (!this.at(')')) {
        for (;;) {
          args.push(this.parseAssignment());
          if (this.eat(',')) continue;
          break;
        }
      }
      this.expect(')');
    }
    return { t: 'new', type, count, args, ...this.loc(start) };
  }

  private parseDelete(): Expr {
    const start = this.expect('delete');
    let array = false;
    if (this.at('[')) {
      this.next();
      this.expect(']');
      array = true;
    }
    const operand = this.parseUnary();
    return { t: 'delete', operand, array, ...this.loc(start) };
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    for (;;) {
      const token = this.peek();
      if (token.k !== 'punct') break;
      if (token.v === '[') {
        this.next();
        const index = this.parseExpression();
        this.expect(']');
        expr = { t: 'index', base: expr, index, ...this.loc(token) };
        continue;
      }
      if (token.v === '(') {
        this.next();
        const args: Expr[] = [];
        if (!this.at(')')) {
          for (;;) {
            args.push(this.parseAssignment());
            if (this.eat(',')) continue;
            break;
          }
        }
        this.expect(')');
        expr = { t: 'call', callee: expr, args, ...this.loc(token) };
        continue;
      }
      if (token.v === '.' || token.v === '->') {
        this.next();
        const nameToken = this.expectIdent('成员名');
        expr = {
          t: 'member',
          base: expr,
          name: nameToken.v,
          arrow: token.v === '->',
          ...this.loc(token),
        };
        continue;
      }
      if (token.v === '++' || token.v === '--') {
        this.next();
        expr = { t: 'postfix', op: token.v, expr, ...this.loc(token) };
        continue;
      }
      break;
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const token = this.peek();
    if (token.k === 'num') {
      this.next();
      return this.makeNumber(token);
    }
    if (token.k === 'char') {
      this.next();
      const value = token.num ?? 0;
      return {
        t: 'num',
        value,
        isFloat: false,
        text: token.v,
        ctype: this.cpp ? { kind: 'char' } : { kind: 'int' },
        ...this.loc(token),
      };
    }
    if (token.k === 'str') {
      this.next();
      // 相邻字符串字面量拼接
      let value = token.v;
      while (this.peek().k === 'str') value += this.next().v;
      return {
        t: 'str',
        value,
        ctype: { kind: 'array', base: { kind: 'char' }, dims: [value.length + 1] },
        ...this.loc(token),
      };
    }
    if (token.k === 'punct' && token.v === '(') {
      this.next();
      const expr = this.parseExpression();
      this.expect(')');
      return expr;
    }
    if (token.k !== 'id') {
      fail(token.file, token.line, `语法错误：表达式位置出现 "${token.v || '文件结束'}"`, '请检查表达式是否完整。');
    }
    if (token.v === 'vector' || (token.v === 'std' && this.peek(1).v === '::' && this.peek(2).v === 'vector')) {
      const start = token;
      if (token.v === 'std') {
        this.next();
        this.next();
      }
      const type = this.parseVectorType();
      if (!this.at('(')) {
        this.errorAt('vector 类型表达式需要构造参数', '例如 vector<int>(n, 0)。');
      }
      return this.parseVectorArgs(type, start);
    }
    if ((token.v === 'greater' || token.v === 'less') && this.peek(1).v === '<') {
      this.errorAt(
        `当前 vector sort 暂不支持 ${token.v}<int>() 比较器`,
        '请使用有名纯比较函数，例如 bool cmp(int a,int b){ return a>b; }。',
      );
    }
    this.next();
    if (token.v === 'nullptr') {
      const zero: Expr = {
        t: 'num',
        value: 0,
        isFloat: false,
        text: '0',
        ctype: { kind: 'int' },
        ...this.loc(token),
      };
      return { t: 'cast', type: ptrTo({ kind: 'void' }), expr: zero, ...this.loc(token) };
    }
    if (token.v === 'true' || token.v === 'false') {
      return {
        t: 'num',
        value: token.v === 'true' ? 1 : 0,
        isFloat: false,
        text: token.v,
        ctype: { kind: 'int' },
        ...this.loc(token),
      };
    }
    const enumValue = this.enumConstants.get(token.v);
    if (enumValue !== undefined) {
      return { t: 'num', value: enumValue, isFloat: false, text: token.v, ctype: { kind: 'int' }, ...this.loc(token) };
    }
    return { t: 'ident', name: token.v, ...this.loc(token) };
  }

  private makeNumber(token: Token): Expr {
    const raw = token.num ?? 0;
    const suffix = token.suffix ?? '';
    let type: CType;
    if (token.isFloat) {
      type = suffix.includes('f') ? { kind: 'float' } : { kind: 'double' };
    } else if (suffix.includes('ll')) {
      type = { kind: 'llong', unsigned: suffix.includes('u') };
    } else if (suffix.includes('l')) {
      type = { kind: 'long', unsigned: suffix.includes('u') };
    } else if (suffix.includes('u')) {
      type = { kind: 'int', unsigned: true };
    } else if (raw > 2147483647) {
      type = raw <= 4294967295 ? { kind: 'int', unsigned: true } : { kind: 'llong' };
    } else {
      type = { kind: 'int' };
    }
    return {
      t: 'num',
      value: raw,
      isFloat: token.isFloat ?? false,
      text: token.v,
      ctype: type,
      ...this.loc(token),
    };
  }

  // ----- 常量表达式 --------------------------------------------------------

  private evalConstInt(expr: Expr): number {
    switch (expr.t) {
      case 'num':
        return Math.trunc(expr.value);
      case 'unary': {
        const v = this.evalConstInt(expr.expr);
        switch (expr.op) {
          case '+':
            return v;
          case '-':
            return -v;
          case '!':
            return v === 0 ? 1 : 0;
          case '~':
            return ~v;
          case 'pre++':
          case 'pre--':
            this.errorAt('常量表达式里不能使用自增/自减', '请改用普通数字。', { ...this.peek(), file: expr.file, line: expr.line });
            break;
          default:
            this.errorAt('常量表达式里不能使用该一元运算', '请改用普通数字或算术表达式。', { ...this.peek(), file: expr.file, line: expr.line });
        }
        break;
      }
      case 'binary': {
        const a = this.evalConstInt(expr.left);
        const b = this.evalConstInt(expr.right);
        switch (expr.op) {
          case '+':
            return a + b;
          case '-':
            return a - b;
          case '*':
            return a * b;
          case '/':
            if (b === 0) this.errorAt('常量表达式除以零', '请检查数组长度等常量。', { ...this.peek(), file: expr.file, line: expr.line });
            return Math.trunc(a / b);
          case '%':
            if (b === 0) this.errorAt('常量表达式取模为零', '请检查数组长度等常量。', { ...this.peek(), file: expr.file, line: expr.line });
            return a % b;
          case '<<':
            return a << b;
          case '>>':
            return a >> b;
          case '&':
            return a & b;
          case '|':
            return a | b;
          case '^':
            return a ^ b;
          case '<':
            return a < b ? 1 : 0;
          case '>':
            return a > b ? 1 : 0;
          case '<=':
            return a <= b ? 1 : 0;
          case '>=':
            return a >= b ? 1 : 0;
          case '==':
            return a === b ? 1 : 0;
          case '!=':
            return a !== b ? 1 : 0;
          case '&&':
            return a !== 0 && b !== 0 ? 1 : 0;
          case '||':
            return a !== 0 || b !== 0 ? 1 : 0;
          default:
            break;
        }
        break;
      }
      case 'cond':
        return this.evalConstInt(expr.cond) !== 0 ? this.evalConstInt(expr.then) : this.evalConstInt(expr.otherwise);
      case 'cast':
        return this.evalConstInt(expr.expr);
      case 'sizeofType':
        return this.sizeofLike(expr.type);
      case 'sizeofExpr':
        return this.sizeofExprLike(expr.expr);
      case 'comma':
        return this.evalConstInt(expr.right);
      default:
        break;
    }
    this.errorAt(
      '数组长度/枚举值必须是常量表达式',
      '不能引用运行时变量（本引擎不支持变长数组）。',
      { ...this.peek(), file: expr.file, line: expr.line },
    );
  }

  private sizeofLike(type: CType): number {
    // 复用运行时的规则；此处只处理常见类型
    switch (type.kind) {
      case 'char':
      case 'bool':
        return 1;
      case 'short':
        return 2;
      case 'int':
      case 'float':
      case 'enum':
        return 4;
      case 'long':
      case 'llong':
      case 'double':
      case 'ptr':
        return 8;
      case 'array': {
        let count = 1;
        for (const d of type.dims ?? []) count *= d < 0 ? 1 : d;
        return count * this.sizeofLike(type.base ?? { kind: 'int' });
      }
      case 'struct': {
        let total = 0;
        for (const field of type.struct?.fields ?? []) total += this.sizeofLike(field.type);
        return total || 1;
      }
      default:
        return 4;
    }
  }

  private sizeofExprLike(expr: Expr): number {
    if (expr.t === 'num') return this.sizeofLike(expr.ctype);
    if (expr.t === 'sizeofType') return this.sizeofLike(expr.type);
    if (expr.t === 'cast') return this.sizeofLike(expr.type);
    this.errorAt('sizeof 的该形式暂不支持作为常量', '请使用 sizeof(类型) 或数字。', {
      ...this.peek(),
      file: expr.file,
      line: expr.line,
    });
  }
}

export interface ParseOutcome {
  program?: CProgram;
  error?: import('./errors').CErrorInfo;
}

/** 单文件便捷解析（供测试） */
export function parseSingleSource(source: string, fileId: string, cpp = false): ParseOutcome {
  const files: PpSourceFile[] = [{ id: fileId, path: fileId, source }];
  try {
    const pp: PreprocessResult = preprocess(files, fileId);
    const tokens = tokenize(pp, fileId);
    const program = new Parser(tokens, files, cpp).parseProgram();
    return { program };
  } catch (err) {
    if (err instanceof Error && 'info' in err) {
      return { error: (err as { info: import('./errors').CErrorInfo }).info };
    }
    throw err;
  }
}

/** 多文件解析：入口文件经预处理后得到单一 translation unit */
export function parseFiles(files: PpSourceFile[], entryId: string, cpp = false): ParseOutcome {
  try {
    const pp = preprocess(files, entryId);
    const tokens = tokenize(pp, entryId);
    const program = new Parser(tokens, files, cpp).parseProgram();
    return { program };
  } catch (err) {
    if (err instanceof Error && 'info' in err) {
      return { error: (err as { info: import('./errors').CErrorInfo }).info };
    }
    throw err;
  }
}
