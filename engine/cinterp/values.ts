/**
 * C 值模型、类型工具与算术语义。
 *
 * 运行时值 CValue 与轨迹契约里的 Val 分离：
 * - CValue 用于执行（保留对象 id、指针偏移、元素类型等内部信息）；
 * - toTraceVal 把 CValue 映射为 shared/trace.ts 的 Prim / Ref。
 */

import type { Prim, Val } from '../../shared/trace';
import type { CType, StructDef } from './ast';
import { fail, CError } from './errors';

export interface NumValue {
  k: 'num';
  n: number;
  t: CType;
  f: boolean;
}

export interface PtrValue {
  k: 'ptr';
  /** 目标对象 id；null 表示空指针 */
  id: number | null;
  /** 以元素为单位的偏移 */
  off: number;
  /** 解引用后的元素类型 */
  elem: CType;
  /** 指向结构体字段时记录字段名 */
  field?: string;
  /** const vector 引用派生的只读视图 */
  readonly?: boolean;
  /** 取得地址时 vector 的 shapeVersion，用于解引用失效检测 */
  shapeVersion?: number;
  /** 二维行指针的列边界；再次下标时检查列越界 */
  rowCols?: number;
}

export interface ObjValue {
  k: 'obj';
  id: number;
  /** 对象自身类型（数组/结构体） */
  t: CType;
  /** 通过 const vector 引用读取时标记只读 */
  readonly?: boolean;
}

export interface FnValue {
  k: 'fn';
  name: string;
}

export interface VoidValue {
  k: 'void';
}

export type CValue = NumValue | PtrValue | ObjValue | FnValue | VoidValue;

export const VOID_VALUE: VoidValue = { k: 'void' };

// ---------------------------------------------------------------------------
// 类型工具
// ---------------------------------------------------------------------------

export function isIntegerType(t: CType): boolean {
  return (
    t.kind === 'char' ||
    t.kind === 'short' ||
    t.kind === 'int' ||
    t.kind === 'long' ||
    t.kind === 'llong' ||
    t.kind === 'bool' ||
    t.kind === 'enum'
  );
}

export function isFloatType(t: CType): boolean {
  return t.kind === 'float' || t.kind === 'double';
}

export function isNumericType(t: CType): boolean {
  return isIntegerType(t) || isFloatType(t);
}

export function isPointerType(t: CType): boolean {
  return t.kind === 'ptr';
}

export function isArrayType(t: CType): boolean {
  return t.kind === 'array';
}

export function isVectorType(t: CType): boolean {
  return t.kind === 'vector';
}

export function isStructType(t: CType): boolean {
  return t.kind === 'struct';
}

function scalarName(t: CType): string {
  switch (t.kind) {
    case 'void':
      return 'void';
    case 'char':
      return t.unsigned ? 'unsigned char' : 'char';
    case 'short':
      return t.unsigned ? 'unsigned short' : 'short';
    case 'int':
      return t.unsigned ? 'unsigned int' : 'int';
    case 'long':
      return t.unsigned ? 'unsigned long' : 'long';
    case 'llong':
      return t.unsigned ? 'unsigned long long' : 'long long';
    case 'float':
      return 'float';
    case 'double':
      return 'double';
    case 'bool':
      return 'bool';
    default:
      return t.kind;
  }
}

export function typeName(t: CType): string {
  switch (t.kind) {
    case 'ptr': {
      const base = t.base ?? { kind: 'void' as const };
      return `${typeName(base)} *`;
    }
    case 'array': {
      const base = t.base ?? { kind: 'int' as const };
      const dims = (t.dims ?? []).map((d) => (d < 0 ? '' : String(d))).join('][');
      return `${typeName(base)}[${dims}]`;
    }
    case 'vector': {
      const elem = t.base ?? { kind: 'int' as const };
      const dims = t.dims ?? [];
      if (dims.length >= 2) {
        // 声明型二维 vector 的 base 已经是行 vector；运行时二维 vector 的 base 是叶类型。
        if (elem.kind === 'vector') return `vector<${typeName(elem)}>`;
        return `vector<vector<${typeName(elem)}>>`;
      }
      return `vector<${typeName(elem)}>`;
    }
    case 'struct':
      return t.alias ?? `struct ${t.structName ?? '?'}`;
    case 'enum':
      return t.alias ?? `enum ${t.structName ?? '?'}`;
    case 'func':
      return '函数';
    default:
      return scalarName(t);
  }
}

/** 指针显示类型（含 * 且对齐 C 习惯） */
export function pointerTypeName(t: CType): string {
  return typeName(t);
}

export function intBits(t: CType): number {
  switch (t.kind) {
    case 'char':
      return 8;
    case 'short':
      return 16;
    case 'bool':
      return 1;
    case 'int':
    case 'enum':
      return 32;
    case 'long':
    case 'llong':
      return 64;
    default:
      return 32;
  }
}

export function sizeofType(t: CType): number {
  switch (t.kind) {
    case 'void':
      return 1;
    case 'bool':
    case 'char':
      return 1;
    case 'short':
      return 2;
    case 'int':
    case 'enum':
      return 4;
    case 'float':
      return 4;
    case 'long':
    case 'llong':
    case 'double':
      return 8;
    case 'ptr':
      return 8;
    case 'array': {
      const dims = t.dims ?? [];
      let count = 1;
      for (const d of dims) count *= Math.max(0, d);
      return count * sizeofType(t.base ?? { kind: 'int' });
    }
    case 'struct': {
      const def = t.struct;
      if (!def) return 1;
      let total = 0;
      for (const field of def.fields) total += sizeofType(field.type);
      // 与常见 C 实现一致地做简单对齐（最大成员对齐，最多 8）
      let align = 1;
      for (const field of def.fields) align = Math.max(align, Math.min(8, sizeofType(field.type)));
      const rem = total % align;
      return rem === 0 ? total : total + (align - rem);
    }
    default:
      return 4;
  }
}

/** 数组/vector 降一维后的元素类型；非数组返回 null */
export function arrayElemType(t: CType): CType | null {
  if (t.kind !== 'array' && t.kind !== 'vector') return null;
  const dims = t.dims ?? [];
  const base = t.base ?? { kind: 'int' as const };
  if (dims.length <= 1) return base;
  return { kind: 'array', base, dims: dims.slice(1) };
}

export function arrayLength(t: CType): number {
  return t.kind === 'array' ? (t.dims?.[0] ?? -1) : -1;
}

export function arrayStride(t: CType): number {
  const elem = arrayElemType(t);
  if (!elem) return 1;
  return sizeofType(elem);
}

export function promoteInteger(t: CType): CType {
  if (t.kind === 'char' || t.kind === 'short' || t.kind === 'bool') return { kind: 'int' };
  if (t.kind === 'enum') return { kind: 'int' };
  return t;
}

export function integerRank(t: CType): number {
  switch (t.kind) {
    case 'bool':
      return 0;
    case 'char':
      return 1;
    case 'short':
      return 2;
    case 'int':
    case 'enum':
      return 3;
    case 'long':
      return 4;
    case 'llong':
      return 5;
    default:
      return 3;
  }
}

export function wrapInteger(n: number, t: CType): number {
  if (!Number.isFinite(n)) return 0;
  const kind = t.kind;
  if (kind === 'bool') return n === 0 ? 0 : 1;
  if (kind === 'float' || kind === 'double') return n;
  const bits = intBits(t);
  if (bits >= 64) {
    const big = BigInt.asUintN(64, BigInt(Math.trunc(n)));
    if (t.unsigned) return Number(big);
    return Number(BigInt.asIntN(64, big));
  }
  const mod = 2 ** bits;
  let x = Math.trunc(n) % mod;
  if (x < 0) x += mod;
  if (!t.unsigned && x >= mod / 2) x -= mod;
  return x;
}

export function num(n: number, t: CType): NumValue {
  if (isFloatType(t)) {
    return { k: 'num', n: t.kind === 'float' ? Math.fround(n) : n, t, f: true };
  }
  return { k: 'num', n: isIntegerType(t) ? wrapInteger(n, t) : n, t, f: false };
}

export function intNum(n: number): NumValue {
  return num(n, { kind: 'int' });
}

export function nullPtr(elem: CType = { kind: 'void' }): PtrValue {
  return { k: 'ptr', id: null, off: 0, elem };
}

export function makePtr(id: number, off: number, elem: CType, field?: string, readonly?: boolean, shapeVersion?: number): PtrValue {
  const ptr: PtrValue = { k: 'ptr', id, off, elem };
  if (field !== undefined) ptr.field = field;
  if (readonly) ptr.readonly = true;
  if (shapeVersion !== undefined) ptr.shapeVersion = shapeVersion;
  return ptr;
}

export function objValue(id: number, t: CType, readonly = false): ObjValue {
  return readonly ? { k: 'obj', id, t, readonly: true } : { k: 'obj', id, t };
}

export function fnValue(name: string): FnValue {
  return { k: 'fn', name };
}

export function isNullPtr(v: CValue): boolean {
  return v.k === 'ptr' && v.id === null;
}

export function valueType(v: CValue): CType {
  switch (v.k) {
    case 'num':
      return v.t;
    case 'ptr':
      return { kind: 'ptr', base: v.elem };
    case 'obj':
      return v.t;
    case 'fn':
      return { kind: 'func' };
    default:
      return { kind: 'void' };
  }
}

export function numOf(v: CValue, file: string, line: number): number {
  if (v.k === 'num') return v.n;
  fail(file, line, '该表达式不是数值', '不能对指针或结构体做数值运算。');
}

export const MAX_EXACT_INTEGER = 2 ** 53;

/** 动画可精确表示的整数：Number 能无损往返 BigInt。 */
export function isExactIntegerNumber(value: number): boolean {
  return Number.isInteger(value) && Number.isFinite(value);
}

export function ensureExactInteger(value: number, file: string, line: number): number {
  if (!isExactIntegerNumber(value)) {
    fail(file, line, '整数超出动画精确范围（2^53）', '请改用真实编译器运行，或缩小整数范围。');
  }
  return value;
}

export function intOf(v: CValue, file: string, line: number): number {
  if (v.k === 'num') {
    if (v.f) {
      if (Math.abs(v.n) > MAX_EXACT_INTEGER) {
        fail(file, line, '整数超出动画精确范围（2^53）', '请改用真实编译器运行，或缩小整数范围。');
      }
      return ensureExactInteger(Math.trunc(v.n), file, line);
    }
    return ensureExactInteger(v.n, file, line);
  }
  if (v.k === 'ptr' && v.id === null) return 0;
  fail(file, line, '需要整数表达式', '指针/结构体不能直接当作整数使用。');
}

export function boolOf(v: CValue, file: string, line: number): boolean {
  if (v.k === 'num') return v.n !== 0;
  if (v.k === 'ptr') return v.id !== null;
  if (v.k === 'obj') return true;
  fail(file, line, '无法判断该值的真假', '函数值不能用于条件表达式。');
}

/**
 * 赋值/传参等场景的隐式转换。
 * 数组值在大多数表达式中退化为指向首元素的指针。
 */
export function convertValue(v: CValue, target: CType, file: string, line: number): CValue {
  if (target.kind === 'void') return VOID_VALUE;
  if (v.k === 'void') {
    fail(file, line, 'void 值不能参与赋值', '请检查函数是否真的返回了值。');
  }
  if (target.kind === 'array') {
    if (v.k === 'obj') return v;
    fail(file, line, `不能把该值赋给数组类型 ${typeName(target)}`, 'C 语言中数组不能整体赋值。');
  }
  if (target.kind === 'struct') {
    if (v.k === 'obj') return v;
    fail(file, line, `不能把该值赋给结构体 ${typeName(target)}`, '结构体赋值需要同类型的结构体值。');
  }
  if (target.kind === 'ptr') {
    if (v.k === 'ptr') {
      if (v.id === null) return nullPtr(target.base ?? { kind: 'void' });
      const ptr = makePtr(v.id, v.off, target.base ?? { kind: 'void' }, v.field, v.readonly, v.shapeVersion);
      if (v.rowCols !== undefined) ptr.rowCols = v.rowCols;
      return ptr;
    }
    if (v.k === 'obj') return makePtr(v.id, 0, target.base ?? { kind: 'void' });
    if (v.k === 'num' && v.n === 0) return nullPtr(target.base ?? { kind: 'void' });
    fail(file, line, `不能把${typeName(valueType(v))}转换为${typeName(target)}`, '只有指针或 0 可以赋给指针变量。');
  }
  if (target.kind === 'enum') {
    const n = intOf(v, file, line);
    return num(n, { ...target });
  }
  if (target.kind === 'bool') {
    return num(boolOf(v, file, line) ? 1 : 0, { kind: 'bool' });
  }
  if (isIntegerType(target)) {
    if (v.k === 'ptr') {
      if (v.id === null) return num(0, target);
      fail(file, line, '指针不能直接转换为整数', '如需打印地址请使用 %p。');
    }
    return num(intOf(v, file, line), target);
  }
  if (isFloatType(target)) {
    return num(numOf(v, file, line), target);
  }
  if (target.kind === 'func') {
    if (v.k === 'fn') return v;
    fail(file, line, '需要函数值', '本引擎不支持函数指针。');
  }
  return v;
}

export function defaultValue(t: CType): CValue {
  if (t.kind === 'ptr') return nullPtr(t.base ?? { kind: 'void' });
  if (t.kind === 'struct' || t.kind === 'array') return VOID_VALUE;
  if (t.kind === 'void') return VOID_VALUE;
  return num(0, t);
}

// ---------------------------------------------------------------------------
// 显示
// ---------------------------------------------------------------------------

export function escapeChar(code: number): string {
  const c = code & 0xff;
  switch (c) {
    case 0:
      return '\\0';
    case 7:
      return '\\a';
    case 8:
      return '\\b';
    case 9:
      return '\\t';
    case 10:
      return '\\n';
    case 11:
      return '\\v';
    case 12:
      return '\\f';
    case 13:
      return '\\r';
    case 34:
      return '\\"';
    case 39:
      return "\\'";
    case 92:
      return '\\\\';
    default:
      if (c >= 32 && c < 127) return String.fromCharCode(c);
      return `\\x${c.toString(16).toUpperCase().padStart(2, '0')}`;
  }
}

export function formatFloat(n: number): string {
  if (!Number.isFinite(n)) return n > 0 ? 'inf' : n < 0 ? '-inf' : 'nan';
  if (Number.isInteger(n)) return n.toFixed(1);
  const rounded = Number(n.toFixed(6));
  return String(rounded);
}

export function formatNum(v: NumValue): string {
  const t = v.t;
  if (t.kind === 'bool') return v.n !== 0 ? 'true' : 'false';
  if (t.kind === 'char') return `'${escapeChar(v.n)}'`;
  if (t.kind === 'enum' && t.enumDef) {
    const found = t.enumDef.values.find((item) => item.value === v.n);
    if (found) return found.name;
  }
  if (isFloatType(t)) return formatFloat(v.n);
  return String(v.n);
}

// ---------------------------------------------------------------------------
// UTF-8 字节helper：C 的 char 数组是字节数组，源码里的中文按 UTF-8 编码存储，
// 输出 %s 时再解码回文本，避免把每个字节当作 Latin-1 字符拼出乱码。
// ---------------------------------------------------------------------------

/** JS 文本 -> UTF-8 字节（0–255） */
export function utf8Encode(text: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const cp = text.codePointAt(i) ?? 0;
    if (cp > 0xffff) i += 1; // 跳过代理对第二个码元
    if (cp <= 0x7f) {
      bytes.push(cp);
    } else if (cp <= 0x7ff) {
      bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp <= 0xffff) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }
  return bytes;
}

/** UTF-8 字节（0–255） -> JS 文本；非法字节退化为 Latin-1 字符以保留原字节 */
export function utf8Decode(bytes: number[]): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i] & 0xff;
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i += 1;
      continue;
    }
    if ((b & 0xe0) === 0xc0 && i + 1 < bytes.length) {
      const b2 = bytes[i + 1] & 0xff;
      if ((b2 & 0xc0) === 0x80) {
        out += String.fromCharCode(((b & 0x1f) << 6) | (b2 & 0x3f));
        i += 2;
        continue;
      }
    }
    if ((b & 0xf0) === 0xe0 && i + 2 < bytes.length) {
      const b2 = bytes[i + 1] & 0xff;
      const b3 = bytes[i + 2] & 0xff;
      if ((b2 & 0xc0) === 0x80 && (b3 & 0xc0) === 0x80) {
        out += String.fromCharCode(((b & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
        i += 3;
        continue;
      }
    }
    if ((b & 0xf8) === 0xf0 && i + 3 < bytes.length) {
      const b2 = bytes[i + 1] & 0xff;
      const b3 = bytes[i + 2] & 0xff;
      const b4 = bytes[i + 3] & 0xff;
      if ((b2 & 0xc0) === 0x80 && (b3 & 0xc0) === 0x80 && (b4 & 0xc0) === 0x80) {
        const cp = ((b & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
        out += String.fromCodePoint(cp);
        i += 4;
        continue;
      }
    }
    out += String.fromCharCode(b);
    i += 1;
  }
  return out;
}

/** 文本的 UTF-8 字节长度（C 的 strlen 语义） */
export function utf8ByteLength(text: string): number {
  let length = 0;
  for (let i = 0; i < text.length; i += 1) {
    const cp = text.codePointAt(i) ?? 0;
    if (cp > 0xffff) {
      i += 1;
      length += 4;
    } else if (cp <= 0x7f) length += 1;
    else if (cp <= 0x7ff) length += 2;
    else length += 3;
  }
  return length;
}

/** CValue -> 轨迹 Val；指针统一显示为 Ref（空指针为 Prim null） */
export function toTraceVal(v: CValue): Val {
  switch (v.k) {
    case 'num':
      return { k: 'prim', t: typeName(v.t), v: formatNum(v) } satisfies Prim;
    case 'ptr':
      if (v.id === null) {
        return { k: 'prim', t: typeName({ kind: 'ptr', base: v.elem }), v: 'nullptr' };
      }
      return { k: 'ref', id: v.id };
    case 'obj':
      return { k: 'ref', id: v.id };
    case 'fn':
      return { k: 'prim', t: '函数', v: v.name };
    default:
      return { k: 'prim', t: 'void', v: 'void' };
  }
}

// ---------------------------------------------------------------------------
// 算术
// ---------------------------------------------------------------------------

function usualArithmeticType(a: CType, b: CType): CType {
  if (a.kind === 'double' || b.kind === 'double') return { kind: 'double' };
  if (a.kind === 'float' || b.kind === 'float') {
    const other = a.kind === 'float' ? b : a;
    if (other.kind === 'long' || other.kind === 'llong' || other.kind === 'double') return { kind: 'double' };
    return { kind: 'float' };
  }
  const pa = promoteInteger(a);
  const pb = promoteInteger(b);
  const ra = integerRank(pa);
  const rb = integerRank(pb);
  if (ra === rb) {
    if (pa.unsigned || pb.unsigned) return { kind: pa.kind, unsigned: true };
    return { kind: pa.kind };
  }
  const win = ra > rb ? pa : pb;
  const lose = ra > rb ? pb : pa;
  if (win.unsigned || lose.unsigned) {
    // 简化但符合常见结果：无符号与更大秩整数混用时结果为无符号
    return { kind: win.kind, unsigned: true };
  }
  return { kind: win.kind };
}

function toArithmeticNum(v: CValue, target: CType, file: string, line: number): number {
  if (v.k !== 'num') fail(file, line, '算术运算需要数值', '函数指针/结构体不能参与算术运算。');
  if (isFloatType(target)) return v.n;
  return intOf(v, file, line);
}

export function bitOp(op: '&' | '|' | '^' | '<<' | '>>', a: number, b: number, t: CType, file: string, line: number): number {
  const bits = intBits(t);
  if (bits >= 64) {
    const trim = t.unsigned ? BigInt.asUintN : BigInt.asIntN;
    const ba = trim(64, BigInt(Math.trunc(a)));
    const bb = trim(64, BigInt(Math.trunc(b)));
    let r: bigint;
    if (op === '&') r = ba & bb;
    else if (op === '|') r = ba | bb;
    else if (op === '^') r = ba ^ bb;
    else if (op === '<<') {
      if (b < 0 || b >= 64) fail(file, line, '移位位数超出范围', '64 位整数的移位位数必须在 0–63 之间。');
      r = ba << bb;
    } else {
      if (b < 0 || b >= 64) fail(file, line, '移位位数超出范围', '64 位整数的移位位数必须在 0–63 之间。');
      r = ba >> bb;
    }
    const number = Number(r);
    if (!Number.isFinite(number) || BigInt(number) !== r) {
      fail(file, line, '整数超出动画精确范围（2^53）', '请改用真实编译器运行，或缩小整数范围。');
    }
    return number;
  }
  if (op === '<<' || op === '>>') {
    if (b < 0 || b >= 32) fail(file, line, '移位位数超出范围', '32 位整数的移位位数必须在 0–31 之间。');
  }
  const x = Math.trunc(a) | 0;
  const y = Math.trunc(b) | 0;
  let r: number;
  switch (op) {
    case '&':
      r = x & y;
      break;
    case '|':
      r = x | y;
      break;
    case '^':
      r = x ^ y;
      break;
    case '<<':
      r = x << y;
      break;
    default:
      r = t.unsigned ? (x >>> 0) >>> y : x >> y;
      break;
  }
  return wrapInteger(r, t);
}

/** 二元算术/比较；指针运算也在这里处理 */
export function applyBinary(op: BinaryOpLike, left: CValue, right: CValue, file: string, line: number): CValue {
  // 指针运算
  if (left.k === 'ptr' || right.k === 'ptr') {
    return pointerBinary(op, left, right, file, line);
  }
  if (left.k !== 'num' || right.k !== 'num') {
    fail(file, line, `运算符 ${op} 的操作数类型不合法`, '请检查表达式是否混用了结构体或函数。');
  }
  const a = left;
  const b = right;
  if (op === '&&' || op === '||') {
    const av = a.n !== 0;
    const bv = b.n !== 0;
    return intNum(op === '&&' ? (av && bv ? 1 : 0) : av || bv ? 1 : 0);
  }
  if (
    op === '==' ||
    op === '!=' ||
    op === '<' ||
    op === '>' ||
    op === '<=' ||
    op === '>='
  ) {
    const result =
      op === '=='
        ? a.n === b.n
        : op === '!='
          ? a.n !== b.n
          : op === '<'
            ? a.n < b.n
            : op === '>'
              ? a.n > b.n
              : op === '<='
                ? a.n <= b.n
                : a.n >= b.n;
    return intNum(result ? 1 : 0);
  }
  if (op === '%') {
    if (a.f || b.f) fail(file, line, '浮点数不能使用 % 运算', '取模只能用于整数。');
    if (b.n === 0) fail(file, line, '整数取模时除数为零', '请先检查除数是否为 0。');
    const t = usualArithmeticType(a.t, b.t);
    return num(Math.trunc(a.n) % Math.trunc(b.n), t);
  }
  if (op === '<<' || op === '>>' || op === '&' || op === '|' || op === '^') {
    if (a.f || b.f) fail(file, line, `浮点数不能使用 ${op} 运算`, '位运算只能用于整数。');
    const t = usualArithmeticType(a.t, b.t);
    const result = bitOp(op, a.n, b.n, t, file, line);
    return num(result, t);
  }
  const t = usualArithmeticType(a.t, b.t);
  const x = toArithmeticNum(a, t, file, line);
  const y = toArithmeticNum(b, t, file, line);
  const checked = (value: number, exact: () => bigint) => {
    if (!isFloatType(t)) {
      const result = exact();
      const number = Number(result);
      if (!Number.isFinite(number) || BigInt(number) !== result) {
        fail(file, line, '整数运算超出动画精确范围（2^53）', '请改用真实编译器运行，或缩小数据范围。');
      }
    }
    return value;
  };
  switch (op) {
    case '+':
      return num(checked(x + y, () => BigInt(x) + BigInt(y)), t);
    case '-':
      return num(checked(x - y, () => BigInt(x) - BigInt(y)), t);
    case '*':
      return num(checked(x * y, () => BigInt(x) * BigInt(y)), t);
    case '/':
      if (isFloatType(t)) {
        // IEEE754：浮点除以零产生 inf / nan，不按运行时错误处理
        return num(x / y, t);
      }
      if (y === 0) fail(file, line, '整数除以零', '请先检查除数是否为 0。');
      return num(Math.trunc(x / y), t);
    default:
      fail(file, line, `未知运算符 ${op}`, '请检查表达式中的运算符。');
  }
}

export type BinaryOpLike = import('./ast').BinaryOp;

function ptrDistance(p: PtrValue, q: PtrValue, file: string, line: number): number {
  if (p.id === null || q.id === null) fail(file, line, '空指针不能参与指针减法', '请检查指针是否已经指向有效对象。');
  if (p.id !== q.id) fail(file, line, '不同对象的指针不能相减', '只能对同一数组/对象内的指针做减法。');
  return p.off - q.off;
}

function ptrStride(pointer: PtrValue): number {
  return Math.max(1, sizeofType(pointer.elem));
}

function pointerBinary(op: BinaryOpLike, left: CValue, right: CValue, file: string, line: number): CValue {
  if (left.k === 'ptr' && right.k === 'num') {
    const n = intOf(right, file, line);
    switch (op) {
      case '+':
        if (left.id === null) fail(file, line, '空指针不能参与指针算术', '请先让指针指向有效对象。');
        {
          const ptr = makePtr(left.id, left.off + n * ptrStride(left), left.elem, left.field, left.readonly, left.shapeVersion);
          if (left.rowCols !== undefined) ptr.rowCols = left.rowCols;
          return ptr;
        }
      case '-':
        if (left.id === null) fail(file, line, '空指针不能参与指针算术', '请先让指针指向有效对象。');
        {
          const ptr = makePtr(left.id, left.off - n * ptrStride(left), left.elem, left.field, left.readonly, left.shapeVersion);
          if (left.rowCols !== undefined) ptr.rowCols = left.rowCols;
          return ptr;
        }
      case '==':
        return intNum(left.id === null && n === 0 ? 1 : 0);
      case '!=':
        return intNum(!(left.id === null && n === 0) ? 1 : 0);
      default:
        fail(file, line, `指针不支持 ${op} 运算`, '指针只支持加减整数、相减、比较。');
    }
  }
  if (left.k === 'num' && right.k === 'ptr') {
    if (op !== '+') {
      if (op === '==' || op === '!=') {
        const same = right.id === null && left.n === 0;
        return intNum(op === '==' ? (same ? 1 : 0) : same ? 0 : 1);
      }
      fail(file, line, `指针不支持 ${op} 运算`, '指针只支持加减整数、相减、比较。');
    }
    if (right.id === null) fail(file, line, '空指针不能参与指针算术', '请先让指针指向有效对象。');
    const ptr = makePtr(right.id, right.off + intOf(left, file, line) * ptrStride(right), right.elem, right.field, right.readonly, right.shapeVersion);
    if (right.rowCols !== undefined) ptr.rowCols = right.rowCols;
    return ptr;
  }
  if (left.k === 'ptr' && right.k === 'ptr') {
    if (op === '-') {
      const distance = ptrDistance(left, right, file, line);
      const stride = ptrStride(left);
      return intNum(stride === 1 ? distance : Math.trunc(distance / stride));
    }
    if (op === '==' || op === '!=') {
      const equal = left.id === right.id && left.off === right.off && left.field === right.field;
      return intNum(op === '==' ? (equal ? 1 : 0) : equal ? 0 : 1);
    }
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      if (left.id !== right.id) fail(file, line, '不能比较不同对象的指针大小', '请只比较同一数组内的指针。');
      const res =
        op === '<' ? left.off < right.off : op === '>' ? left.off > right.off : op === '<=' ? left.off <= right.off : left.off >= right.off;
      return intNum(res ? 1 : 0);
    }
    fail(file, line, `指针不支持 ${op} 运算`, '指针只支持加减整数、相减、比较。');
  }
  fail(file, line, '指针与结构体不能混合运算', '请检查操作数类型。');
}

export function applyUnary(op: '+' | '-' | '!' | '~', value: CValue, file: string, line: number): CValue {
  if (op === '!') {
    if (value.k === 'ptr') return intNum(value.id === null ? 1 : 0);
    if (value.k === 'num') return intNum(value.n === 0 ? 1 : 0);
    fail(file, line, '! 的操作数类型不合法', '请检查表达式。');
  }
  if (value.k !== 'num') fail(file, line, `一元 ${op} 需要数值`, '指针/结构体不能参与该运算。');
  if (op === '+') return num(value.n, value.t);
  if (op === '-') return num(-value.n, value.t);
  const t = promoteInteger(value.t);
  return num(~intOf(value, file, line), t);
}

export function isCError(err: unknown): err is CError {
  return err instanceof CError;
}
