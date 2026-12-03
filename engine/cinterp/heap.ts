/**
 * 运行时对象仓库（堆 + 栈对象）。
 *
 * 对象是轨迹里的 Obj：id 递增、ver 每次内容变化 +1、addr 用符号化 @0xXX。
 * 指针的 off 使用「字节偏移」，数组元素访问、指针算术与结构体字段都按字节解析；
 * 这样 (char*)p、指针强制转换、行指针等常见 C 语义可以共用一套寻址逻辑。
 */

import type { Obj, ObjId, ObjKind, Val } from '../../shared/trace';
import type { CType, StructDef } from './ast';
import type { CValue } from './values';
import {
  arrayElemType,
  convertValue,
  defaultValue,
  makePtr,
  nullPtr,
  num,
  objValue,
  sizeofType,
  toTraceVal,
  typeName,
  utf8Decode,
} from './values';
import { CError, fail } from './errors';

export interface HeapLoc {
  file: string;
  line: number;
}

export interface HeapObject {
  id: ObjId;
  kind: ObjKind;
  type: string;
  addr: string;
  alive: boolean;
  ver: number;
  /** 结构变化版本：元素引用/迭代器失效检测使用。 */
  shapeVersion?: number;
  /** 二维行视图：父矩阵 id、行号、行长度和父矩阵结构版本。 */
  rowOf?: ObjId;
  rowIndex?: number;
  rowLength?: number;
  rowShapeVersion?: number;
  /** 新二维模型：外层拥有独立行对象，行对象 id 稳定。 */
  rowIds?: ObjId[];
  /** 行对象所属外层矩阵与当前行号（仅用于展示/定位）。 */
  parentMatrixId?: ObjId;
  cap?: number;
  tag?: string;
  scalar?: CValue;
  elems?: CValue[];
  dims?: number[];
  fields?: Map<string, CValue>;
  fieldOrder?: string[];
  elemType?: CType;
  structDef?: StructDef;
  isHeap: boolean;
  /** 堆对象的分配来源：malloc 家族还是 new/delete */
  origin?: 'malloc' | 'new';
  /** 创建该对象的栈帧深度；-1 表示全局/静态 */
  frameDepth: number;
  byteSize?: number;
  /** 物理上内嵌的子对象（数组元素结构体 / 结构体里的数组），销毁时级联 */
  ownedIds?: number[];
}

export interface AllocOptions {
  frameDepth: number;
  isHeap?: boolean;
  origin?: 'malloc' | 'new';
  loc?: HeapLoc;
}

function product(dims: number[]): number {
  let total = 1;
  for (const d of dims) total *= Math.max(0, d);
  return total;
}

function inferStructKind(def: StructDef): 'node' | 'struct' {
  for (const field of def.fields) {
    if (field.type.kind === 'ptr' && field.type.base?.kind === 'struct' && field.type.base.structName === def.name) {
      return 'node';
    }
  }
  if (/(node|tree|treenode|listnode)/i.test(def.name)) return 'node';
  return 'struct';
}

export class Heap {
  readonly objects = new Map<ObjId, HeapObject>();

  private nextId = 1;

  private readonly dirty = new Set<ObjId>();

  private readonly removed = new Set<ObjId>();

  constructor(
    private readonly maxObjects: number,
    private readonly loc: () => HeapLoc,
  ) {}

  private checkCapacity(): void {
    if (this.objects.size >= this.maxObjects) {
      const { file, line } = this.loc();
      throw new CError(
        {
          file,
          line,
          message: `对象数量超过上限（${this.maxObjects}）`,
          hint: '请减少动态分配的结点数量，或提高 limits.maxObjects。',
        },
        'objects',
      );
    }
  }

  private addrOf(id: number): string {
    return `@0x${id.toString(16).toUpperCase().padStart(2, '0')}`;
  }

  private addObject(obj: Omit<HeapObject, 'id' | 'addr' | 'ver' | 'alive'>): HeapObject {
    this.checkCapacity();
    const id = this.nextId;
    this.nextId += 1;
    const created: HeapObject = {
      id,
      addr: this.addrOf(id),
      ver: 0,
      alive: true,
      ...obj,
    };
    this.objects.set(id, created);
    this.dirty.add(id);
    return created;
  }

  touch(obj: HeapObject): void {
    obj.ver += 1;
    if (obj.alive) this.dirty.add(obj.id);
    if (obj.parentMatrixId !== undefined) {
      const parent = this.objects.get(obj.parentMatrixId);
      if (parent?.alive) {
        parent.ver += 1;
        this.dirty.add(parent.id);
      }
    }
  }

  get(id: ObjId, loc: HeapLoc = this.loc()): HeapObject {
    const obj = this.objects.get(id);
    if (!obj) {
      fail(loc.file, loc.line, `访问了不存在的对象 #${id}`, '这通常是解释器内部错误，请反馈给开发者。');
    }
    if (!obj.alive) {
      fail(loc.file, loc.line, `访问了已释放的内存（对象 #${id}）`, '请检查 free/delete 后是否还在使用该指针。');
    }
    return obj;
  }

  // -------------------------------------------------------------------------
  // 创建
  // -------------------------------------------------------------------------

  createScalar(type: CType, value: CValue, options: AllocOptions): CValue {
    const obj = this.addObject({
      kind: 'scalar',
      type: typeName(type),
      scalar: value,
      cap: 1,
      isHeap: options.isHeap ?? false,
      origin: options.origin,
      frameDepth: options.frameDepth,
    });
    return objValue(obj.id, type);
  }

  /** 为变量分配默认值：标量返回 Prim 值，数组/结构体返回对象引用 */
  allocateVariable(type: CType, options: AllocOptions): CValue {
    if (type.kind === 'array' || type.kind === 'struct') {
      return this.allocateAggregate(type, options);
    }
    return defaultValue(type);
  }

  private allocateAggregate(type: CType, options: AllocOptions): CValue {
    if (type.kind === 'struct') return this.allocateStruct(type, options);
    if (type.kind === 'array') return this.allocateArray(type, options);
    return defaultValue(type);
  }

  allocateStruct(type: CType, options: AllocOptions): CValue {
    const def = type.struct;
    if (!def) {
      fail(options.loc?.file ?? this.loc().file, options.loc?.line ?? this.loc().line, `结构体 ${type.structName ?? '?'} 缺少定义`, '请检查 struct 定义顺序。');
    }
    const kind = inferStructKind(def);
    const obj = this.addObject({
      kind,
      type: `struct ${def.name}`,
      structDef: def,
      fields: new Map<string, CValue>(),
      fieldOrder: [],
      isHeap: options.isHeap ?? false,
      origin: options.origin,
      frameDepth: options.frameDepth,
      ownedIds: [],
    });
    for (const field of def.fields) {
      const value = this.allocateFieldValue(field.type, options, obj);
      obj.fields?.set(field.name, value);
      obj.fieldOrder?.push(field.name);
    }
    return objValue(obj.id, type);
  }

  private allocateFieldValue(type: CType, options: AllocOptions, owner: HeapObject): CValue {
    if (type.kind === 'array' || type.kind === 'struct') {
      const value = this.allocateAggregate(type, options);
      if (value.k === 'obj') owner.ownedIds?.push(value.id);
      return value;
    }
    return defaultValue(type);
  }

  allocateArray(type: CType, options: AllocOptions, kindOverride?: ObjKind): CValue {
    const dims = (type.dims ?? []).map((d) => (d < 0 ? 0 : d));
    const base = type.base ?? { kind: 'int' as const };
    const count = product(dims);
    const elems: CValue[] = [];
    const ownedIds: ObjId[] = [];
    for (let i = 0; i < count; i += 1) {
      if (base.kind === 'array' || base.kind === 'struct') {
        const value = this.allocateAggregate(base, options);
        if (value.k === 'obj') ownedIds.push(value.id);
        elems.push(value);
      } else {
        elems.push(defaultValue(base));
      }
    }
    const kind: ObjKind = kindOverride ?? (dims.length >= 2 ? 'matrix' : 'array');
    const obj = this.addObject({
      kind,
      type: typeName(type),
      elems,
      dims,
      cap: count,
      elemType: base,
      isHeap: options.isHeap ?? false,
      origin: options.origin,
      frameDepth: options.frameDepth,
      ownedIds,
    });
    return objValue(obj.id, type);
  }

  /** 堆内存块：malloc/new 出来的裸对象，首次访问时按指针元素类型物化 */
  /** vector<int> / vector<vector<int>> 的教学运行时表示。 */
  allocateVector(
    type: CType,
    dims: number[],
    fill: CValue,
    options: AllocOptions,
  ): CValue {
    const safeDims = dims.length > 0 ? dims.map((d) => Math.max(0, Math.floor(d))) : [0];
    if (safeDims.length >= 2) {
      return this.allocateMatrixRows(type, safeDims[0], new Array(safeDims[1]).fill(fill), options);
    }
    const count = product(safeDims);
    const elems: CValue[] = [];
    for (let i = 0; i < count; i += 1) elems.push(fill);
    const obj = this.addObject({
      kind: 'vector',
      type: typeName(type),
      elems,
      dims: safeDims,
      cap: count,
      elemType: type.base ?? { kind: 'int' },
      isHeap: options.isHeap ?? false,
      origin: options.origin,
      frameDepth: options.frameDepth,
      ownedIds: [],
    });
    return objValue(obj.id, type);
  }

  /** 新二维模型：外层只保存 rowIds，每行是独立 vector<int> 对象。 */
  allocateMatrixRows(type: CType, rowCount: number, values: CValue[], options: AllocOptions): CValue {
    const n = Math.max(0, Math.floor(rowCount));
    const leaf = type.base?.base ?? { kind: 'int' as const };
    const outer = this.addObject({
      kind: 'matrix',
      type: typeName(type),
      dims: [n],
      cap: n,
      elemType: leaf,
      isHeap: options.isHeap ?? false,
      origin: options.origin,
      frameDepth: options.frameDepth,
      ownedIds: [],
      rowIds: [],
    });
    for (let rowIndex = 0; rowIndex < n; rowIndex += 1) {
      const rowId = this.addRowObject(values, leaf, options.frameDepth, outer.id, rowIndex, false);
      outer.rowIds!.push(rowId);
      outer.ownedIds!.push(rowId);
    }
    this.touch(outer);
    return objValue(outer.id, type);
  }

  addRowObject(
    values: CValue[],
    leaf: CType,
    frameDepth: number,
    parentMatrixId: ObjId | undefined,
    rowIndex: number,
    isHeap: boolean,
  ): ObjId {
    const elems = values.map((value) => convertValue(value, leaf, '', 0));
    const row = this.addObject({
      kind: 'vector',
      type: typeName({ kind: 'vector', base: leaf }),
      elems,
      dims: [elems.length],
      cap: elems.length,
      elemType: leaf,
      isHeap,
      frameDepth,
      ownedIds: [],
      parentMatrixId,
      rowIndex,
    });
    return row.id;
  }

  /** 外层 append：深复制传入行，不共享可变行。 */
  appendRow(outer: HeapObject, source: HeapObject, loc: HeapLoc): ObjId {
    const rowId = this.addRowObject(
      source.elems ?? [],
      outer.elemType ?? { kind: 'int' },
      outer.frameDepth,
      outer.id,
      outer.rowIds?.length ?? 0,
      false,
    );
    outer.rowIds ??= [];
    outer.ownedIds ??= [];
    outer.rowIds.push(rowId);
    outer.ownedIds.push(rowId);
    outer.cap = Math.max(outer.cap ?? 0, outer.rowIds.length);
    outer.shapeVersion = (outer.shapeVersion ?? 0) + 1;
    this.touch(outer);
    return rowId;
  }

  /** 堆内存块：malloc/new 出来的裸对象，首次访问时按指针元素类型物化。 */
  /** 创建二维行视图对象；元素读写仍回到父矩阵，不复制行。 */
  createRowView(parentId: ObjId, rowIndex: number, rowLength: number, frameDepth: number, loc: HeapLoc): CValue {
    const parent = this.get(parentId, loc);
    const type: CType = { kind: 'vector', base: { kind: 'int' }, dims: [rowLength] };
    const obj = this.addObject({
      kind: 'vector',
      type: typeName(type),
      dims: [rowLength],
      cap: rowLength,
      elemType: { kind: 'int' },
      isHeap: false,
      frameDepth,
      ownedIds: [],
      rowOf: parentId,
      rowIndex,
      rowLength,
      rowShapeVersion: parent.shapeVersion ?? 0,
    });
    return objValue(obj.id, type);
  }

  /** 按值复制一行，作为独立一维 vector，修改不影响父矩阵。 */
  cloneRow(parentId: ObjId, rowIndex: number, rowLength: number, frameDepth: number, loc: HeapLoc): CValue {
    const parent = this.get(parentId, loc);
    const elems: CValue[] = [];
    for (let col = 0; col < rowLength; col += 1) {
      elems.push(parent.elems?.[rowIndex * rowLength + col] ?? defaultValue({ kind: 'int' }));
    }
    const type: CType = { kind: 'vector', base: { kind: 'int' }, dims: [rowLength] };
    const obj = this.addObject({
      kind: 'vector',
      type: typeName(type),
      elems,
      dims: [rowLength],
      cap: rowLength,
      elemType: { kind: 'int' },
      isHeap: false,
      frameDepth,
      ownedIds: [],
    });
    return objValue(obj.id, type);
  }

  allocateHeapBytes(byteSize: number, options: AllocOptions): CValue {
    const obj = this.addObject({
      kind: 'heapobj',
      type: 'void *',
      byteSize: Math.max(0, byteSize),
      cap: Math.max(0, byteSize),
      isHeap: true,
      origin: options.origin ?? 'malloc',
      frameDepth: options.frameDepth,
    });
    return makePtr(obj.id, 0, { kind: 'void' });
  }

  /** 根据类型为 new 分配：标量也要有独立对象 */
  allocateNew(type: CType, options: AllocOptions): CValue {
    const heapOptions: AllocOptions = { ...options, isHeap: true, origin: 'new' };
    if (type.kind === 'array') {
      const value = this.allocateArray(type, heapOptions);
      if (value.k === 'obj') {
        const elem = type.base ?? { kind: 'int' as const };
        return makePtr(value.id, 0, elem);
      }
      return value;
    }
    if (type.kind === 'struct') {
      const value = this.allocateStruct(type, heapOptions);
      if (value.k === 'obj') return makePtr(value.id, 0, type);
      return value;
    }
    const value = defaultValue(type);
    const ref = this.createScalar(type, value, heapOptions);
    if (ref.k === 'obj') return makePtr(ref.id, 0, type);
    return ref;
  }

  /** 字符串字面量对象；text 是字节串（每个字符的码点即一个字节） */
  createStringLiteral(text: string): CValue {
    const chars: CValue[] = [];
    for (let i = 0; i < text.length; i += 1) chars.push(num(text.charCodeAt(i) & 0xff, { kind: 'char' }));
    chars.push(num(0, { kind: 'char' }));
    const type: CType = { kind: 'array', base: { kind: 'char' }, dims: [chars.length] };
    const obj = this.addObject({
      kind: 'string',
      type: typeName(type),
      elems: chars,
      dims: [chars.length],
      cap: chars.length,
      elemType: { kind: 'char' },
      isHeap: false,
      frameDepth: -1,
      ownedIds: [],
    });
    return makePtr(obj.id, 0, { kind: 'char' });
  }

  // -------------------------------------------------------------------------
  // 物化（malloc 裸内存 -> 具体结构）
  // -------------------------------------------------------------------------

  ensureArray(obj: HeapObject, elemType: CType, loc: HeapLoc): HeapObject {
    if (obj.kind !== 'heapobj' || obj.elems) return obj;
    if (obj.byteSize === undefined) return obj;
    const size = Math.max(1, sizeofType(elemType));
    const count = Math.floor(obj.byteSize / size);
    if (count <= 0) {
      fail(loc.file, loc.line, '堆内存块大小不足以容纳一个元素', '请检查 malloc/new 的字节数。');
    }
    const options: AllocOptions = { frameDepth: obj.frameDepth, isHeap: true };
    const elems: CValue[] = [];
    const ownedIds: ObjId[] = [];
    for (let i = 0; i < count; i += 1) {
      if (elemType.kind === 'array' || elemType.kind === 'struct') {
        const value = this.allocateAggregate(elemType, options);
        if (value.k === 'obj') ownedIds.push(value.id);
        elems.push(value);
      } else {
        elems.push(defaultValue(elemType));
      }
    }
    obj.elems = elems;
    obj.dims = [count];
    obj.cap = count;
    obj.elemType = elemType;
    obj.ownedIds = ownedIds;
    obj.kind = 'array';
    obj.type = typeName({ kind: 'array', base: elemType, dims: [count] });
    this.touch(obj);
    return obj;
  }

  ensureStruct(obj: HeapObject, structType: CType, loc: HeapLoc): HeapObject {
    if (obj.fields && obj.structDef) return obj;
    const def = structType.struct;
    if (!def) {
      fail(loc.file, loc.line, '无法确定结构体布局', '请检查 struct 定义。');
    }
    if (obj.kind !== 'heapobj' && obj.kind !== 'struct' && obj.kind !== 'node') return obj;
    obj.fields = new Map<string, CValue>();
    obj.fieldOrder = [];
    obj.structDef = def;
    obj.ownedIds = obj.ownedIds ?? [];
    for (const field of def.fields) {
      const value = this.allocateFieldValue(field.type, { frameDepth: obj.frameDepth, isHeap: true }, obj);
      obj.fields.set(field.name, value);
      obj.fieldOrder.push(field.name);
    }
    obj.kind = inferStructKind(def);
    obj.type = `struct ${def.name}`;
    this.touch(obj);
    return obj;
  }

  // -------------------------------------------------------------------------
  // 读写
  // -------------------------------------------------------------------------

  readElement(obj: HeapObject, index: number, loc: HeapLoc): CValue {
    if (!obj.elems) fail(loc.file, loc.line, '该对象不是数组，不能下标访问', '请检查类型是否为数组或指针。');
    if (index < 0 || index >= obj.elems.length) {
      fail(
        loc.file,
        loc.line,
        `数组下标越界（下标 ${index}，长度 ${obj.elems.length}）`,
        'C 语言不检查越界，但本引擎会按运行时错误处理；请检查循环边界。',
      );
    }
    return obj.elems[index];
  }

  writeElement(obj: HeapObject, index: number, value: CValue, loc: HeapLoc): void {
    if (!obj.elems) fail(loc.file, loc.line, '该对象不是数组，不能下标赋值', '请检查类型是否为数组或指针。');
    if (index < 0 || index >= obj.elems.length) {
      fail(
        loc.file,
        loc.line,
        `数组下标越界（下标 ${index}，长度 ${obj.elems.length}）`,
        '本引擎把越界写当作运行时错误；请检查循环边界。',
      );
    }
    obj.elems[index] = value;
    this.touch(obj);
  }

  readField(obj: HeapObject, name: string, loc: HeapLoc): CValue {
    if (!obj.fields) fail(loc.file, loc.line, '该对象没有字段', '请检查是否对非结构体使用了 . 或 ->。');
    if (!obj.fields.has(name)) {
      const available = obj.fieldOrder?.join(', ') ?? '';
      fail(loc.file, loc.line, `结构体没有字段 ${name}`, available ? `可用字段：${available}。` : '请检查结构体定义。');
    }
    return obj.fields.get(name) as CValue;
  }

  writeField(obj: HeapObject, name: string, value: CValue, loc: HeapLoc): void {
    if (!obj.fields) fail(loc.file, loc.line, '该对象没有字段', '请检查是否对非结构体使用了 . 或 ->。');
    if (!obj.fields.has(name)) {
      const available = obj.fieldOrder?.join(', ') ?? '';
      fail(loc.file, loc.line, `结构体没有字段 ${name}`, available ? `可用字段：${available}。` : '请检查结构体定义。');
    }
    obj.fields.set(name, value);
    this.touch(obj);
  }

  readScalar(obj: HeapObject, loc: HeapLoc): CValue {
    if (!obj.scalar) fail(loc.file, loc.line, '该对象不是标量，不能解引用取值', '请检查指针的元素类型。');
    return obj.scalar;
  }

  writeScalar(obj: HeapObject, value: CValue, loc: HeapLoc): void {
    if (!obj.scalar) fail(loc.file, loc.line, '该对象不是标量，不能解引用赋值', '请检查指针的元素类型。');
    obj.scalar = value;
    this.touch(obj);
  }

  readCharAt(obj: HeapObject, byteOffset: number, loc: HeapLoc): number {
    if (obj.scalar) {
      if (byteOffset !== 0) fail(loc.file, loc.line, '标量指针的偏移超出范围', '请检查指针算术。');
      if (obj.scalar.k !== 'num') fail(loc.file, loc.line, '该内存不是字符数据', '请使用字符串或字符数组。');
      return obj.scalar.n & 0xff;
    }
    if (!obj.elems) fail(loc.file, loc.line, '该内存块尚未初始化', '请检查 malloc 后是否先写入数据。');
    const index = byteOffset;
    if (index < 0 || index >= obj.elems.length) {
      fail(loc.file, loc.line, `字符串读写越界（偏移 ${index}，长度 ${obj.elems.length}）`, '请检查缓冲区大小与写入长度。');
    }
    const v = obj.elems[index];
    if (v.k !== 'num') fail(loc.file, loc.line, '该内存不是字符数据', '请使用字符数组或字符串。');
    return v.n & 0xff;
  }

  writeCharAt(obj: HeapObject, byteOffset: number, code: number, loc: HeapLoc): void {
    if (obj.scalar) {
      if (byteOffset !== 0) fail(loc.file, loc.line, '标量指针的偏移超出范围', '请检查指针算术。');
      obj.scalar = num(code, { kind: 'char' });
      this.touch(obj);
      return;
    }
    if (!obj.elems) fail(loc.file, loc.line, '该内存块尚未初始化', '请检查 malloc/new 后的使用。');
    const index = byteOffset;
    if (index < 0 || index >= obj.elems.length) {
      fail(loc.file, loc.line, `字符串写入越界（偏移 ${index}，长度 ${obj.elems.length}）`, '请检查目标缓冲区大小。');
    }
    obj.elems[index] = num(code, { kind: 'char' });
    this.touch(obj);
  }

  /** memset：按字节填充，兼容 int/long 数组（0 与 0xFF 为常见用法） */
  memsetBytes(ptr: CValue, byte: number, count: number, loc: HeapLoc): void {
    if (ptr.k !== 'ptr') fail(loc.file, loc.line, 'memset 需要指针', '请检查第一个参数。');
    if (ptr.id === null) fail(loc.file, loc.line, '空指针不能传给 memset', '请先分配内存。');
    const obj = this.get(ptr.id, loc);
    const elemType = obj.elemType ?? ptr.elem;
    if (obj.kind === 'heapobj') this.ensureArray(obj, elemType, loc);
    const b = byte & 0xff;
    if (obj.scalar) {
      if (ptr.off !== 0 || count <= 0) return;
      if (b === 0) {
        obj.scalar = defaultValue(elemType);
      } else if (b === 0xff) {
        obj.scalar = num(-1, elemType);
      } else {
        obj.scalar = num(b, { kind: 'char' });
      }
      this.touch(obj);
      return;
    }
    if (!obj.elems) fail(loc.file, loc.line, 'memset 的目标不是数组', '请检查指针类型。');
    const size = Math.max(1, sizeofType(elemType));
    const totalBytes = obj.elems.length * size;
    if (ptr.off < 0 || ptr.off + count > totalBytes) {
      fail(
        loc.file,
        loc.line,
        `memset 越界（字节偏移 ${ptr.off}，长度 ${count}，容量 ${totalBytes}）`,
        '请检查缓冲区大小与 memset 的字节数。',
      );
    }
    if (count <= 0) return;
    const first = Math.floor(ptr.off / size);
    const last = Math.floor((ptr.off + count - 1) / size);
    for (let i = first; i <= last; i += 1) {
      if (i < 0 || i >= obj.elems.length) continue;
      if (b === 0) {
        obj.elems[i] = defaultValue(elemType);
      } else if (b === 0xff) {
        obj.elems[i] = num(-1, elemType);
      } else if (elemType.kind === 'char') {
        obj.elems[i] = num(b, elemType);
      } else {
        let value = 0;
        for (let k = 0; k < size; k += 1) value += b * 2 ** (8 * k);
        obj.elems[i] = num(value, elemType);
      }
    }
    this.touch(obj);
  }

  readCStringBytes(ptr: CValue, loc: HeapLoc): number[] {
    if (ptr.k !== 'ptr') fail(loc.file, loc.line, '需要字符串指针', '请检查参数类型。');
    if (ptr.id === null) fail(loc.file, loc.line, '空指针不能作为字符串读取', '请先让指针指向有效字符数组。');
    const obj = this.get(ptr.id, loc);
    if (obj.kind === 'heapobj') this.ensureArray(obj, { kind: 'char' }, loc);
    const bytes: number[] = [];
    let offset = ptr.off;
    const limit = obj.scalar ? 1 : Math.max(1, obj.cap ?? obj.elems?.length ?? 1);
    for (let i = 0; i < limit; i += 1) {
      const code = this.readCharAt(obj, offset, loc);
      if (code === 0) return bytes;
      bytes.push(code);
      offset += 1;
      if (obj.scalar) break;
    }
    return bytes;
  }

  readCString(ptr: CValue, loc: HeapLoc): string {
    return utf8Decode(this.readCStringBytes(ptr, loc));
  }

  // -------------------------------------------------------------------------
  // 复制 / 销毁
  // -------------------------------------------------------------------------

  cloneObjectTree(value: CValue, frameDepth: number, loc: HeapLoc): CValue {
    if (value.k !== 'obj') return value;
    const src = this.get(value.id, loc);
    if (src.rowOf !== undefined && src.rowIndex !== undefined && src.rowLength !== undefined) {
      return this.cloneRow(src.rowOf, src.rowIndex, src.rowLength, frameDepth, loc);
    }
    if (src.rowIds) {
      const outer = this.addObject({
        kind: 'matrix',
        type: src.type,
        dims: src.dims ? [...src.dims] : undefined,
        cap: src.cap,
        elemType: src.elemType,
        isHeap: src.isHeap,
        origin: src.origin,
        frameDepth,
        ownedIds: [],
        rowIds: [],
      });
      for (const rowId of src.rowIds) {
        const row = this.get(rowId, loc);
        const cloned = this.cloneObjectTree(objValue(row.id, { kind: 'vector', base: row.elemType ?? { kind: 'int' }, dims: row.dims ?? [row.elems?.length ?? 0] }), frameDepth, loc);
        if (cloned.k === 'obj') {
          const rowObj = this.get(cloned.id, loc);
          rowObj.parentMatrixId = outer.id;
          rowObj.rowIndex = outer.rowIds!.length;
          outer.rowIds!.push(cloned.id);
          outer.ownedIds!.push(cloned.id);
        }
      }
      return objValue(outer.id, { ...value.t, base: { kind: 'vector', base: src.elemType ?? { kind: 'int' } } });
    }
    const obj = this.addObject({
      kind: src.kind,
      type: src.type,
      elems: src.elems ? [] : undefined,
      dims: src.dims ? [...src.dims] : undefined,
      cap: src.cap,
      tag: src.tag,
      scalar: src.scalar,
      fields: src.fields ? new Map<string, CValue>() : undefined,
      fieldOrder: src.fieldOrder ? [...src.fieldOrder] : undefined,
      elemType: src.elemType,
      structDef: src.structDef,
      byteSize: src.byteSize,
      isHeap: src.isHeap,
      origin: src.origin,
      frameDepth,
      ownedIds: [],
    });
    if (src.elems && obj.elems) {
      for (const item of src.elems) {
        if (item.k === 'obj') {
          const cloned = this.cloneObjectTree(item, frameDepth, loc);
          if (cloned.k === 'obj') obj.ownedIds?.push(cloned.id);
          obj.elems.push(cloned);
        } else {
          obj.elems.push(item);
        }
      }
    }
    if (src.fields && obj.fields && src.fieldOrder) {
      for (const key of src.fieldOrder) {
        const item = src.fields.get(key);
        if (item === undefined) continue;
        if (item.k === 'obj') {
          const cloned = this.cloneObjectTree(item, frameDepth, loc);
          if (cloned.k === 'obj') obj.ownedIds?.push(cloned.id);
          obj.fields.set(key, cloned);
        } else {
          obj.fields.set(key, item);
        }
      }
    }
    return objValue(obj.id, value.t);
  }

  copyStructInto(dst: HeapObject, src: HeapObject, loc: HeapLoc): void {
    if (!dst.fields || !src.fields) fail(loc.file, loc.line, '结构体复制失败：对象缺少字段', '请检查结构体定义。');
    dst.fields = new Map<string, CValue>();
    dst.fieldOrder = [];
    dst.ownedIds = [];
    for (const key of src.fieldOrder ?? []) {
      const item = src.fields.get(key);
      if (item === undefined) continue;
      if (item.k === 'obj') {
        const cloned = this.cloneObjectTree(item, dst.frameDepth, loc);
        if (cloned.k === 'obj') dst.ownedIds?.push(cloned.id);
        dst.fields.set(key, cloned);
      } else {
        dst.fields.set(key, item);
      }
      dst.fieldOrder.push(key);
    }
    dst.structDef = src.structDef;
    dst.type = src.type;
    dst.kind = src.kind;
    this.touch(dst);
  }

  /** 把一个 vector 的内容复制进已有对象，保持目标对象 id/身份不变。 */
  copyVectorInto(dst: HeapObject, src: HeapObject, loc: HeapLoc): void {
    if (dst.kind !== 'vector' && dst.kind !== 'matrix') {
      fail(loc.file, loc.line, '引用赋值目标不是 vector', '教学运行时内部错误。');
    }
    if (src.kind !== 'vector' && src.kind !== 'matrix') {
      fail(loc.file, loc.line, 'vector 赋值来源不是 vector', '请检查赋值表达式。');
    }
    if (src.rowOf !== undefined && src.rowIndex !== undefined && src.rowLength !== undefined) {
      const temp = this.cloneRow(src.rowOf, src.rowIndex, src.rowLength, dst.frameDepth, loc);
      if (temp.k === 'obj') {
        this.copyVectorInto(dst, this.get(temp.id, loc), loc);
        this.destroyIfAlive(temp.id);
      }
      return;
    }
    if (src.rowIds) {
      for (const childId of dst.ownedIds ?? []) this.destroyIfAlive(childId);
      dst.kind = 'matrix';
      dst.type = src.type;
      dst.dims = src.dims ? [...src.dims] : undefined;
      dst.cap = src.cap;
      dst.elemType = src.elemType;
      dst.elems = undefined;
      dst.rowIds = [];
      dst.ownedIds = [];
      dst.shapeVersion = (dst.shapeVersion ?? 0) + 1;
      for (const rowId of src.rowIds) {
        const row = this.get(rowId, loc);
        const cloned = this.cloneObjectTree(objValue(row.id, { kind: 'vector', base: row.elemType ?? { kind: 'int' }, dims: row.dims ?? [row.elems?.length ?? 0] }), dst.frameDepth, loc);
        if (cloned.k === 'obj') {
          const rowObj = this.get(cloned.id, loc);
          rowObj.parentMatrixId = dst.id;
          rowObj.rowIndex = dst.rowIds.length;
          dst.rowIds.push(cloned.id);
          dst.ownedIds!.push(cloned.id);
        }
      }
      this.touch(dst);
      return;
    }
    if (dst.rowIds) {
      // 兼容旧扁平 matrix 来源：迁移为独立行。
      const cols = src.dims?.[1] ?? 0;
      const rows = src.dims?.[0] ?? 0;
      const values: CValue[][] = [];
      for (let r = 0; r < rows; r += 1) values.push((src.elems ?? []).slice(r * cols, r * cols + cols));
      for (const childId of dst.ownedIds ?? []) this.destroyIfAlive(childId);
      dst.rowIds = [];
      dst.ownedIds = [];
      dst.dims = [rows];
      dst.cap = rows;
      dst.shapeVersion = (dst.shapeVersion ?? 0) + 1;
      for (let r = 0; r < rows; r += 1) {
        const rowId = this.addRowObject(values[r] ?? [], dst.elemType ?? { kind: 'int' }, dst.frameDepth, dst.id, r, false);
        dst.rowIds.push(rowId);
        dst.ownedIds!.push(rowId);
      }
      this.touch(dst);
      return;
    }
    if (dst.id === src.id) return;
    for (const childId of dst.ownedIds ?? []) this.destroyIfAlive(childId);
    dst.kind = src.kind;
    dst.type = src.type;
    dst.dims = src.dims ? [...src.dims] : undefined;
    dst.cap = src.cap;
    dst.elemType = src.elemType;
    dst.tag = src.tag;
    dst.elems = [];
    dst.ownedIds = [];
    dst.shapeVersion = (dst.shapeVersion ?? 0) + 1;
    for (const item of src.elems ?? []) {
      if (item.k === 'obj') {
        const cloned = this.cloneObjectTree(item, dst.frameDepth, loc);
        if (cloned.k === 'obj') dst.ownedIds?.push(cloned.id);
        dst.elems.push(cloned);
      } else {
        dst.elems.push(item);
      }
    }
    this.touch(dst);
  }

  /** 释放对象；级联销毁内嵌子对象。重复释放会得到中文运行时错误。 */
  destroy(id: ObjId, loc: HeapLoc): void {
    const obj = this.objects.get(id);
    if (!obj) fail(loc.file, loc.line, `释放了不存在的对象 #${id}`, '这通常是解释器内部错误。');
    if (!obj.alive) {
      fail(loc.file, loc.line, '重复释放已经 free/delete 的内存', '请检查是否对同一指针调用了两次 free，或存在两个指向同一块的指针。');
    }
    obj.alive = false;
    this.dirty.delete(id);
    this.removed.add(id);
    for (const childId of obj.ownedIds ?? []) {
      const child = this.objects.get(childId);
      if (child && child.alive) {
        child.alive = false;
        this.dirty.delete(childId);
        this.removed.add(childId);
      }
    }
  }

  destroyIfAlive(id: ObjId): void {
    const obj = this.objects.get(id);
    if (!obj || !obj.alive) return;
    this.destroy(id, { file: '', line: 1 });
  }

  // -------------------------------------------------------------------------
  // 轨迹导出
  // -------------------------------------------------------------------------

  takeDirty(): HeapObject[] {
    const ids = [...this.dirty].sort((a, b) => a - b);
    this.dirty.clear();
    const result: HeapObject[] = [];
    for (const id of ids) {
      const obj = this.objects.get(id);
      if (obj && obj.alive) result.push(obj);
    }
    return result;
  }

  takeRemoved(): ObjId[] {
    const ids = [...this.removed].sort((a, b) => a - b);
    this.removed.clear();
    return ids;
  }

  clearPending(): void {
    this.dirty.clear();
    this.removed.clear();
  }

  exportObject(obj: HeapObject): Obj {
    const base: Obj = {
      id: obj.id,
      ver: obj.ver,
      kind: obj.kind,
      type: obj.type,
      alive: obj.alive,
      addr: obj.addr,
    };
    if (obj.cap !== undefined) base.cap = obj.cap;
    if (obj.tag) base.tag = obj.tag;
    if (obj.scalar) {
      base.elems = [toTraceVal(obj.scalar)];
      return base;
    }
    if (obj.fields) {
      const fields: Record<string, Val> = {};
      for (const key of obj.fieldOrder ?? [...obj.fields.keys()]) {
        const value = obj.fields.get(key);
        if (value !== undefined) fields[key] = toTraceVal(value);
      }
      base.fields = fields;
      return base;
    }
    if (obj.rowIds) {
      const rowIds = [...obj.rowIds];
      base.rowIds = rowIds;
      const rows: Val[][] = [];
      for (const rowId of rowIds) {
        const row = this.get(rowId, { file: '', line: 0 });
        rows.push((row.elems ?? []).map(toTraceVal));
      }
      base.rows = rows;
      return base;
    }
    if (obj.elems) {
      const dims = obj.dims ?? [obj.elems.length];
      if (obj.kind === 'string') {
        const chars: Val[] = [];
        for (const ch of obj.elems) {
          if (ch.k === 'num' && (ch.n & 0xff) === 0) break;
          chars.push(toTraceVal(ch));
        }
        base.elems = chars;
        base.cap = obj.cap ?? dims[0] ?? chars.length;
        return base;
      }
      if (dims.length >= 2) {
        const rowLen = Math.max(1, dims[dims.length - 1]);
        const rows: Val[][] = [];
        for (let i = 0; i < obj.elems.length; i += rowLen) {
          rows.push(obj.elems.slice(i, i + rowLen).map(toTraceVal));
        }
        base.rows = rows;
        return base;
      }
      base.elems = obj.elems.map(toTraceVal);
      return base;
    }
    if (obj.kind === 'heapobj') {
      base.elems = [];
      if (obj.byteSize !== undefined) base.cap = obj.byteSize;
    }
    return base;
  }
}

/** 读取值作为 C 语言里的字符串（用于 printf %s 等），失败返回 null */
export function tryReadString(heap: Heap, value: CValue, loc: HeapLoc): string | null {
  try {
    return heap.readCString(value, loc);
  } catch (err) {
    if (err instanceof CError) return null;
    throw err;
  }
}

/** 判定值是否是空指针 */
export function isNullValue(value: CValue): boolean {
  return value.k === 'ptr' && value.id === null;
}

/** 计算数组降维后的指针元素类型 */
export function decayElementType(arrayType: CType): CType {
  const elem = arrayElemType(arrayType);
  return elem ?? { kind: 'int' };
}

/** 默认指针（空指针） */
export function emptyPointer(): CValue {
  return nullPtr({ kind: 'void' });
}
