/**
 * C/C++ 子集的 AST 与类型表示。
 *
 * 设计约定：
 * - 类型用规范化结构的 CType 表示；数组的维度统一放在 dims 中（最外层在前），
 *   元素类型放在 base 中，这样多维数组可以按扁平存储 + 维度切片处理。
 * - 每个表达式/语句都带 (file, line)，file 是调用方传入的文件 id，line 是 1-based
 *   原始行号（跨 #include 也保持原文件行号）。
 */

export type ScalarKind =
  | 'void'
  | 'char'
  | 'short'
  | 'int'
  | 'long'
  | 'llong'
  | 'float'
  | 'double'
  | 'bool';

export type TypeKind = ScalarKind | 'ptr' | 'array' | 'struct' | 'enum' | 'func' | 'vector';

export interface StructField {
  name: string;
  type: CType;
}

export interface StructDef {
  name: string;
  fields: StructField[];
}

export interface EnumValue {
  name: string;
  value: number;
}

export interface EnumDef {
  name: string;
  values: EnumValue[];
}

export interface CType {
  kind: TypeKind;
  /** 整数是否无符号 */
  unsigned?: boolean;
  /** 指针/数组的元素类型 */
  base?: CType;
  /** 数组各维长度，最外层在前；-1 表示长度待推断（仅声明处） */
  dims?: number[];
  /** struct / enum 的标签名 */
  structName?: string;
  struct?: StructDef;
  enumDef?: EnumDef;
  isConst?: boolean;
  /** typedef 别名，仅用于显示 */
  alias?: string;
}

export interface Loc {
  file: string;
  line: number;
}

// ---------------------------------------------------------------------------
// 表达式
// ---------------------------------------------------------------------------

export type UnaryOp = '+' | '-' | '!' | '~' | '*' | '&' | 'pre++' | 'pre--';
export type PostfixOp = '++' | '--';
export type BinaryOp =
  | '+'
  | '-'
  | '*'
  | '/'
  | '%'
  | '<<'
  | '>>'
  | '<'
  | '>'
  | '<='
  | '>='
  | '=='
  | '!='
  | '&'
  | '^'
  | '|'
  | '&&'
  | '||';
export type AssignOp = '=' | '+=' | '-=' | '*=' | '/=' | '%=' | '<<=' | '>>=' | '&=' | '^=' | '|=';

export interface NumLit extends Loc {
  t: 'num';
  value: number;
  isFloat: boolean;
  text: string;
  ctype: CType;
}

export interface StrLit extends Loc {
  t: 'str';
  value: string;
  ctype: CType;
}

export interface IdentExpr extends Loc {
  t: 'ident';
  name: string;
}

export interface UnaryExpr extends Loc {
  t: 'unary';
  op: UnaryOp;
  expr: Expr;
}

export interface PostfixExpr extends Loc {
  t: 'postfix';
  op: PostfixOp;
  expr: Expr;
}

export interface BinaryExpr extends Loc {
  t: 'binary';
  op: BinaryOp;
  left: Expr;
  right: Expr;
}

export interface AssignExpr extends Loc {
  t: 'assign';
  op: AssignOp;
  target: Expr;
  value: Expr;
}

export interface CondExpr extends Loc {
  t: 'cond';
  cond: Expr;
  then: Expr;
  otherwise: Expr;
}

export interface CommaExpr extends Loc {
  t: 'comma';
  left: Expr;
  right: Expr;
}

export interface CallExpr extends Loc {
  t: 'call';
  callee: Expr;
  args: Expr[];
}

export interface IndexExpr extends Loc {
  t: 'index';
  base: Expr;
  index: Expr;
}

export interface MemberExpr extends Loc {
  t: 'member';
  base: Expr;
  name: string;
  /** true 表示 ->，false 表示 . */
  arrow: boolean;
}

export interface SizeofTypeExpr extends Loc {
  t: 'sizeofType';
  type: CType;
}

export interface SizeofExpr extends Loc {
  t: 'sizeofExpr';
  expr: Expr;
}

export interface CastExpr extends Loc {
  t: 'cast';
  type: CType;
  expr: Expr;
}

export interface NewExpr extends Loc {
  t: 'new';
  type: CType;
  /** new T[n] 的元素个数；undefined 表示单个对象 */
  count?: Expr;
  args: Expr[];
}

export interface DeleteExpr extends Loc {
  t: 'delete';
  operand: Expr;
  array: boolean;
}

export interface InitListExpr extends Loc {
  t: 'initList';
  items: Expr[];
}

/** 受限 vector 构造：a(n)、a(n, value)、vector<int>(n, value) */
export interface VectorConstructExpr extends Loc {
  t: 'vectorConstruct';
  type: CType;
  args: Expr[];
}

export type Expr =
  | NumLit
  | StrLit
  | IdentExpr
  | UnaryExpr
  | PostfixExpr
  | BinaryExpr
  | AssignExpr
  | CondExpr
  | CommaExpr
  | CallExpr
  | IndexExpr
  | MemberExpr
  | SizeofTypeExpr
  | SizeofExpr
  | CastExpr
  | NewExpr
  | DeleteExpr
  | InitListExpr
  | VectorConstructExpr;

// ---------------------------------------------------------------------------
// 声明与语句
// ---------------------------------------------------------------------------

export type StorageClass = 'auto' | 'static' | 'extern' | 'typedef' | 'global';

export interface VarDecl extends Loc {
  name: string;
  type: CType;
  init?: Expr;
  storage: StorageClass;
  /** range-for / auto 推断出的引用绑定 */
  isRef?: boolean;
  /** 声明使用 auto/auto&，具体类型由初始化器推断 */
  isAuto?: boolean;
  isConst?: boolean;
}

export interface FuncParam extends Loc {
  name: string;
  type: CType;
  /** vector 参数是否为引用绑定 */
  isRef?: boolean;
}

export interface BlockStmt extends Loc {
  t: 'block';
  items: Stmt[];
}

export interface DeclStmt extends Loc {
  t: 'decl';
  decls: VarDecl[];
}

export interface ExprStmt extends Loc {
  t: 'expr';
  expr: Expr | null;
}

export interface IfStmt extends Loc {
  t: 'if';
  cond: Expr;
  then: Stmt;
  otherwise?: Stmt;
}

export interface WhileStmt extends Loc {
  t: 'while';
  cond: Expr;
  body: Stmt;
}

export interface DoWhileStmt extends Loc {
  t: 'do';
  body: Stmt;
  cond: Expr;
}

export interface ForStmt extends Loc {
  t: 'for';
  init?: Stmt;
  cond?: Expr;
  step?: Expr;
  body: Stmt;
}

/** 受限 range-for：for (T x : a)、for (auto& x : a) */
export interface RangeForStmt extends Loc {
  t: 'rangeFor';
  declType: CType;
  declName: string;
  isRef: boolean;
  isConst: boolean;
  range: Expr;
  body: Stmt;
}

export interface SwitchGroup {
  /** undefined 表示 default */
  value?: number;
  line: number;
  stmts: Stmt[];
}

export interface SwitchStmt extends Loc {
  t: 'switch';
  disc: Expr;
  groups: SwitchGroup[];
}

export interface BreakStmt extends Loc {
  t: 'break';
}

export interface ContinueStmt extends Loc {
  t: 'continue';
}

export interface ReturnStmt extends Loc {
  t: 'return';
  expr?: Expr;
}

export interface EmptyStmt extends Loc {
  t: 'empty';
}

export type Stmt =
  | BlockStmt
  | DeclStmt
  | ExprStmt
  | IfStmt
  | WhileStmt
  | DoWhileStmt
  | ForStmt
  | RangeForStmt
  | SwitchStmt
  | BreakStmt
  | ContinueStmt
  | ReturnStmt
  | EmptyStmt;

export interface FuncDef extends Loc {
  name: string;
  retType: CType;
  params: FuncParam[];
  variadic: boolean;
  body: Stmt | null;
}

export interface ProgramFileInfo {
  id: string;
  path: string;
}

export interface CProgram {
  kind: 'cprogram';
  files: ProgramFileInfo[];
  functions: FuncDef[];
  globals: VarDecl[];
  structs: StructDef[];
  enums: EnumDef[];
}

// ---------------------------------------------------------------------------
// 类型构造辅助
// ---------------------------------------------------------------------------

export const T_VOID: CType = { kind: 'void' };
export const T_CHAR: CType = { kind: 'char' };
export const T_INT: CType = { kind: 'int' };
export const T_LONG: CType = { kind: 'long' };
export const T_LLONG: CType = { kind: 'llong' };
export const T_FLOAT: CType = { kind: 'float' };
export const T_DOUBLE: CType = { kind: 'double' };
export const T_BOOL: CType = { kind: 'bool' };

export function ptrTo(base: CType): CType {
  return { kind: 'ptr', base };
}

export function arrayOf(base: CType, dims: number[]): CType {
  return { kind: 'array', base, dims };
}

/** vector<int> / vector<vector<int>> 的受限类型。dims 记录教学运行时的维度。 */
export function vectorOf(base: CType, dims: number[] = []): CType {
  return { kind: 'vector', base, dims };
}

export function isScalarKind(kind: TypeKind): kind is ScalarKind {
  return (
    kind === 'void' ||
    kind === 'char' ||
    kind === 'short' ||
    kind === 'int' ||
    kind === 'long' ||
    kind === 'llong' ||
    kind === 'float' ||
    kind === 'double' ||
    kind === 'bool'
  );
}

export function isIntegerKind(kind: TypeKind): boolean {
  return kind === 'char' || kind === 'short' || kind === 'int' || kind === 'long' || kind === 'llong' || kind === 'bool';
}

export function isFloatKind(kind: TypeKind): boolean {
  return kind === 'float' || kind === 'double';
}
