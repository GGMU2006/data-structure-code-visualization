/**
 * 树遍历执行器 + 轨迹录制。
 *
 * 录制策略（与 shared/trace.ts 契约一致）：
 * - 语句执行前录一条 line 步；函数进入录 call、返回前录 return；
 * - malloc/new 录 alloc、free/delete 录 free、printf 等录 io；
 * - 每步只带自上一录制步以来 ver 变化的对象（dirty）与被销毁对象 id（removed）；
 * - 预算（执行步/录制步/深度/对象数/输出字节/墙钟）触发时截断并写 meta。
 */

import type { CProgram, BlockStmt, CType, Expr, FuncDef, Stmt, StructDef, SwitchGroup, VarDecl } from './ast';
import { arrayOf, ptrTo } from './ast';
import { CError, fail, toErrorInfo } from './errors';
import type { DirectiveMap } from '../../shared/directives';
import { parseDirectives } from '../../shared/directives';
import type {
  Explain,
  ExplainKind,
  Frame,
  FrameVar,
  ObjId,
  Step,
  StepKind,
  Touch,
  Trace,
  TraceError,
  TraceMeta,
  Val,
} from '../../shared/trace';
import { computeStats } from '../../shared/trace';
import type { HeapObject } from './heap';
import { Heap } from './heap';
import {
  VOID_VALUE,
  applyBinary,
  applyUnary,
  arrayElemType,
  boolOf,
  convertValue,
  defaultValue,
  fnValue,
  intOf,
  makePtr,
  nullPtr,
  num,
  numOf,
  objValue,
  sizeofType,
  toTraceVal,
  typeName,
  utf8ByteLength,
  utf8Encode,
  type CValue,
  type PtrValue,
} from './values';
import { Rng, formatPrintf, scanInput, type ScanSpec } from './builtins';

const MAX_EXACT_INTEGER_BIGINT = 2n ** 53n;

function formatIntegerValue(n: number): string {
  if (!Number.isInteger(n)) return String(n);
  return BigInt(n).toString();
}

/** 所有整数文本入口（cin / scanf / atoi）共用同一精确范围校验。 */
function parseExactIntegerText(text: string, base: 0 | 10 | 16, file: string, line: number): number {
  const clean = text.trim();
  const sign = clean.startsWith('-') ? -1n : 1n;
  const body = clean.replace(/^[+-]/, '');
  let value: bigint;
  try {
    if (base === 16 || /^0[xX]/.test(body)) {
      value = BigInt(`0x${body.replace(/^0[xX]/, '')}`);
    } else if (base === 0 && /^0[0-7]+$/.test(body)) {
      value = BigInt(`0o${body.slice(1)}`);
    } else {
      value = BigInt(body || '0');
    }
  } catch {
    fail(file, line, '整数格式无效', '请检查输入中的整数格式。');
  }
  value *= sign;
  const number = Number(value);
  if (!Number.isFinite(number) || BigInt(number) !== value) {
    fail(file, line, '整数超出动画精确范围（2^53）', '请改用真实编译器运行，或缩小整数范围。');
  }
  return number;
}

export interface EngineFile {
  id: string;
  path: string;
  source: string;
}

export interface EngineLimits {
  maxExecSteps: number;
  maxTraceSteps: number;
  maxTraceBytes: number;
  maxDepth: number;
  maxObjects: number;
  maxOutputBytes: number;
  timeMs: number;
}

export interface ExecOptions {
  program: CProgram;
  files: EngineFile[];
  limits: EngineLimits;
  stdin: string;
  entryFile: string;
  language: 'c' | 'cpp';
  /** 源码降级产生的逻辑类型元数据；按声明位置绑定，不按变量名推断 */
  logicalTypes?: LogicalTypeHint[];
}

/**
 * 一条可追溯的降级记录：`file:line` 处的 `name` 声明实际表示 `logicalType`，
 * 其逻辑长度由同一作用域的 `sizeName` 承载。
 */
export interface LogicalTypeHint {
  file: string;
  line: number;
  name: string;
  logicalType: string;
  sizeName: string;
}

interface HeapLoc {
  file: string;
  line: number;
}

interface Cell {
  name: string;
  type: CType;
  value: CValue;
  /** 函数引用参数绑定的原对象 id；赋值必须写回该对象。 */
  refObjId?: ObjId;
  scope: 'local' | 'param' | 'global';
  objId?: ObjId;
  /** range-for T& / const T& 绑定的元素左值。 */
  alias?: LValue;
  readonly?: boolean;
  /** 变量所属作用域：取地址生成的 scalar 对象随该作用域销毁 */
  scopeRef?: Scope;
  /** static 局部变量的对象不随栈帧销毁 */
  staticCell?: boolean;
  /** 稳定绑定 id：同名/不同调用/嵌套作用域的身份 */
  bindingId?: string;
  /** 同一函数激活内、同一源码声明的稳定 key（循环迭代复用） */
  bindingKey?: string;
  /** 引擎降级出的逻辑类型（如 vector<string>），来自转换元数据而非变量名 */
  logicalType?: string;
  /** 逻辑长度的伴随变量；与容器在源码同一作用域成对声明 */
  sizeCell?: Cell;
}

interface Scope {
  vars: Map<string, Cell>;
  objIds: ObjId[];
}

interface FrameState {
  name: string;
  depth: number;
  activationId: number;
  scopes: Scope[];
  order: string[];
  file: string;
  line: number;
  retType: CType;
  objIds: ObjId[];
}

type Flow =
  | { t: 'normal' }
  | { t: 'break' }
  | { t: 'continue' }
  | { t: 'return'; value: CValue };

const NORMAL: Flow = { t: 'normal' };

interface LValue {
  type: CType;
  assignable: boolean;
  /** const vector 元素/引用派生的只读左值 */
  readonly?: boolean;
  /** 行视图整体赋值/长度变化由 D3 处理 */
  rowView?: boolean;
  get(): CValue;
  /** 轨迹观察用：不触发用户访问/失效检查 */
  peek?(): CValue;
  /** 轨迹观察用：引用是否仍有效（不抛用户错误） */
  isValid?(): boolean;
  set(value: CValue): void;
  address(): PtrValue;
}

class Halt extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(`halt:${reason}`);
    this.name = 'Halt';
    this.reason = reason;
  }
}

const BUILTIN_NAMES = new Set([
  'printf',
  'puts',
  'putchar',
  'scanf',
  'strlen',
  'strcmp',
  'strcpy',
  'strncpy',
  'memset',
  'srand',
  'rand',
  'abs',
  'sqrt',
  'log',
  'log10',
  'pow',
  'fabs',
  'floor',
  'ceil',
  'round',
  'min',
  'max',
  'sort',
  'atoi',
  '__cv_substr',
  '__cv_concat',
  '__cv_strdup',
  '__cv_assign_str_slot',
  '__cv_sort_int',
  '__cv_sort_ll',
  '__cv_sort_double',
  '__cv_reverse_int',
  '__cv_reverse_ll',
  '__cv_reverse_double',
  '__cv_sort_concat_str',
  '__cv_concat_gt',
  '__cv_pq_push',
  '__cv_pq_pop',
  '__cv_set_insert',
  '__cv_set_erase',
  '__cv_set_count',
  '__cv_map_index_int',
  '__cv_map_index_str',
  '__cv_map_count_int',
  '__cv_map_count_str',
  '__cv_map_erase_int',
  '__cv_map_erase_str',
  '__cv_set_insert_str',
  '__cv_set_erase_str',
  '__cv_set_count_str',
  '__cv_list_push_front',
  '__cv_list_pop_front',
  '__cv_resize_int',
  '__cv_resize_ll',
  '__cv_resize_double',
  '__cv_vec_push_str',
  '__cv_read_str',
  'malloc',
  'calloc',
  'realloc',
  'free',
  '__codeverse_cout',
  '__codeverse_cout_precision',
  '__codeverse_cin',
]);

function isBuiltin(name: string): boolean {
  return BUILTIN_NAMES.has(name);
}

function containsCompare(expr: Expr | null | undefined): boolean {
  if (!expr) return false;
  switch (expr.t) {
    case 'binary':
      if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(expr.op)) return true;
      return containsCompare(expr.left) || containsCompare(expr.right);
    case 'unary':
      return expr.op === '!' || containsCompare(expr.expr);
    case 'cond':
      return containsCompare(expr.cond) || containsCompare(expr.then) || containsCompare(expr.otherwise);
    case 'comma':
      return containsCompare(expr.left) || containsCompare(expr.right);
    case 'assign':
      return containsCompare(expr.value);
    case 'cast':
      return containsCompare(expr.expr);
    default:
      return false;
  }
}

function containsWrite(expr: Expr | null | undefined): boolean {
  if (!expr) return false;
  switch (expr.t) {
    case 'assign':
      return true;
    case 'postfix':
      return true;
    case 'unary':
      return expr.op === 'pre++' || expr.op === 'pre--' || containsWrite(expr.expr);
    case 'comma':
      return containsWrite(expr.left) || containsWrite(expr.right);
    case 'call':
      return expr.args.some((arg) => containsWrite(arg));
    case 'binary':
      return containsWrite(expr.left) || containsWrite(expr.right);
    default:
      return false;
  }
}



export class Interp {
  private readonly program: CProgram;

  private readonly files: EngineFile[];

  private readonly limits: EngineLimits;

  private readonly stdinText: string;

  private readonly entryFile: string;

  private readonly language: 'c' | 'cpp';

  private readonly heap: Heap;

  private readonly functions = new Map<string, FuncDef>();

  private bindingSeq = 0;

  private frameSeq = 0;

  private readonly bindingIds = new Map<string, string>();
  private readonly directives = new Map<string, DirectiveMap>();

  private readonly globals = new Map<string, Cell>();

  private readonly globalOrder: string[] = [];

  private readonly frames: FrameState[] = [];

  private readonly steps: Step[] = [];

  private readonly exported = new Set<ObjId>();

  private readonly stringCache = new WeakMap<Expr, PtrValue>();

  private readonly staticCells = new Map<string, Cell>();

  private readonly rng = new Rng();

  private stdinPos = 0;

  private outBuf = '';

  /** 即使停止录制，也继续收集最终 stdout（受 maxOutputBytes 限制） */
  private finalOutput = '';

  private halted = false;

  private outputTruncated = false;

  /** 当前步累计的数组元素访问（读取/写入），录制时随 step.touches 输出 */
  private touches: Touch[] = [];

  private outputBytes = 0;

  private execSteps = 0;

  private readonly startedAt = Date.now();

  private lastFile: string;

  private lastLine = 1;

  private truncated = false;

  private limitsHit?: string;

  private recording = true;

  /** 已录制轨迹的近似字节数（JSON 字符数）。 */
  private traceBytes = 0;

  private readonly traceByteLimited: boolean;

  private error?: TraceError;

  /** 声明位置 -> 逻辑类型（容器身份来自源码位置，不是变量名） */
  private readonly logicalTypeByDecl = new Map<string, LogicalTypeHint>();

  /** 声明位置 -> 逻辑长度的伴随变量声明 */
  private readonly logicalSizeByDecl = new Map<string, LogicalTypeHint>();

  constructor(options: ExecOptions) {
    this.program = options.program;
    this.files = options.files;
    this.limits = options.limits;
    this.stdinText = options.stdin;
    this.entryFile = options.entryFile;
    this.language = options.language;
    this.traceByteLimited = Number.isFinite(this.limits.maxTraceBytes) && this.limits.maxTraceBytes < Number.MAX_SAFE_INTEGER;
    this.lastFile = options.entryFile;
    this.heap = new Heap(this.limits.maxObjects, () => ({ file: this.lastFile, line: this.lastLine }));
    for (const file of this.files) this.directives.set(file.id, parseDirectives(file.source));
    for (const hint of options.logicalTypes ?? []) {
      this.logicalTypeByDecl.set(`${hint.file}:${hint.line}:${hint.name}`, hint);
      this.logicalSizeByDecl.set(`${hint.file}:${hint.line}:${hint.sizeName}`, hint);
    }
    for (const fn of this.program.functions) {
      if (fn.body) this.functions.set(fn.name, fn);
      else if (!this.functions.has(fn.name)) this.functions.set(fn.name, fn);
    }
  }

  // =========================================================================
  // 顶层
  // =========================================================================

  run(): Trace {
    try {
      this.initGlobals();
      const main = this.functions.get('main');
      if (!main || !main.body) {
        throw new CError({
          file: this.entryFile,
          line: 1,
          message: '找不到 main 函数',
          hint: '请提供一个 int main() 入口函数。',
        });
      }
      this.lastFile = main.file;
      this.lastLine = main.line;
      this.callFunction(main, [], { file: main.file, line: main.line });
    } catch (err) {
      this.handleError(err);
    }
    if (!this.error) {
      try {
        this.record('end', this.lastFile, Math.max(1, this.lastLine));
      } catch {
        // 结束步失败不应影响最终轨迹
      }
    }
    return this.buildTrace();
  }

  private handleError(err: unknown): void {
    if (err instanceof Halt) {
      this.halted = true;
      this.markTruncated(err.reason);
      if (this.steps.length === 0) this.pushSyntheticEnd();
      return;
    }
    const info =
      err instanceof CError
        ? err.info
        : toErrorInfo(err, { file: this.lastFile, line: this.lastLine });
    if (err instanceof CError && err.limit) this.markTruncated(err.limit);
    this.error = info;
    if (this.recording && this.steps.length < this.limits.maxTraceSteps) {
      try {
        this.record('error', info.file, info.line, undefined, info.message);
      } catch {
        if (this.steps.length === 0) this.pushSyntheticEnd();
      }
    } else if (this.steps.length === 0) {
      this.pushSyntheticEnd();
    }
  }

  private pushSyntheticEnd(): void {
    this.frames.length = 0;
    const step: Step = {
      i: this.steps.length,
      file: this.lastFile,
      line: Math.max(1, this.lastLine),
      kind: 'end',
      frames: [],
      dirty: [],
      removed: [],
    };
    this.steps.push(step);
  }

  private buildTrace(): Trace {
    const meta: TraceMeta = {
      language: this.language,
      files: this.files.map((file) => ({ id: file.id, path: file.path })),
    };
    if (this.truncated) {
      meta.truncated = true;
      if (this.limitsHit) meta.limitsHit = this.limitsHit;
    }
    const trace: Trace = { meta, steps: this.steps };
    meta.completed = !this.error && !this.halted;
    trace.output = this.finalOutput;
    if (this.outputTruncated) meta.outputTruncated = true;
    if (this.error) trace.error = this.error;
    trace.stats = computeStats(this.steps, this.outputBytes);
    return trace;
  }

  private initGlobals(): void {
    for (const decl of this.program.globals) {
      const cell = this.buildCell(decl, null, -1);
      cell.scope = 'global';
      this.globals.set(decl.name, cell);
      this.globalOrder.push(decl.name);
    }
    for (const decl of this.program.globals) this.applyLogicalType(decl, this.globals);
  }

  /**
   * 把转换元数据绑定到真正的声明单元上：容器拿逻辑类型与对象 tag，
   * 逻辑长度变量与容器互相引用（同一作用域声明，天然区分同名变量）。
   */
  private applyLogicalType(decl: VarDecl, lookup: ReadonlyMap<string, Cell>): void {
    const containerHint = this.logicalTypeByDecl.get(`${decl.file}:${decl.line}:${decl.name}`);
    if (containerHint) {
      const cell = lookup.get(decl.name);
      if (cell) {
        cell.logicalType = containerHint.logicalType;
        if (cell.value.k === 'obj') {
          const obj = this.heap.objects.get(cell.value.id);
          if (obj) obj.tag = 'stringVector';
        }
      }
    }
    const sizeHint = this.logicalSizeByDecl.get(`${decl.file}:${decl.line}:${decl.name}`);
    if (sizeHint) {
      const container = lookup.get(sizeHint.name);
      const size = lookup.get(decl.name);
      if (container && size) container.sizeCell = size;
    }
  }

  // =========================================================================
  // 预算 / 录制
  // =========================================================================

  private tick(): void {
    this.execSteps += 1;
    if (this.execSteps > this.limits.maxExecSteps) throw new Halt('steps');
    if ((this.execSteps & 127) === 0 && Date.now() - this.startedAt > this.limits.timeMs) {
      throw new Halt('time');
    }
  }

  private markTruncated(reason: string): void {
    this.truncated = true;
    if (!this.limitsHit) this.limitsHit = reason;
  }

  private directiveFor(file: string, line: number): Explain | undefined {
    const map = this.directives.get(file);
    if (!map) return undefined;
    const direct = map.get(line);
    if (direct) {
      return { kind: direct.kind, note: direct.note, focus: direct.focus ? [...direct.focus] : undefined };
    }
    const previous = map.get(line - 1);
    if (previous) {
      return { kind: previous.kind, note: previous.note, focus: previous.focus ? [...previous.focus] : undefined };
    }
    return undefined;
  }

  private record(kind: StepKind, file: string, line: number, inferred?: ExplainKind, noteOverride?: string): void {
    if (!this.recording) return;
    if (this.steps.length >= this.limits.maxTraceSteps) {
      this.recording = false;
      this.markTruncated('traceSteps');
      return;
    }
    this.lastFile = file;
    this.lastLine = Math.max(1, line);
    const frames: Frame[] = this.frames.map((frame) => this.snapshotFrame(frame));
    const dirtyObjects = this.heap.takeDirty().map((obj) => this.heap.exportObject(obj));
    for (const obj of dirtyObjects) this.exported.add(obj.id);
    const removed = this.heap.takeRemoved().filter((id) => this.exported.has(id));
    for (const id of removed) this.exported.delete(id);
    const out = this.outBuf;
    this.outBuf = '';
    const directive = this.directiveFor(file, line);
    const explain: Explain = {};
    const kind2 = directive?.kind ?? inferred;
    if (kind2) explain.kind = kind2;
    if (directive?.note) explain.note = directive.note;
    if (directive?.focus && directive.focus.length > 0) explain.focus = directive.focus;
    if (noteOverride) explain.note = noteOverride;
    const step: Step = {
      i: this.steps.length,
      file,
      line: Math.max(1, line),
      kind,
      frames,
      dirty: dirtyObjects,
      removed,
    };
    if (out) step.out = out;
    if (explain.kind || explain.note || explain.focus?.length) step.explain = explain;
    if (this.touches.length > 0) {
      const unique: Touch[] = [];
      const seen = new Set<string>();
      for (const touch of this.touches) {
        const key = `${touch.objId}:${touch.at.join(',')}:${touch.kind}`;
        if (seen.has(key)) continue;
        seen.add(key);
        unique.push(touch);
        if (unique.length >= 24) break;
      }
      step.touches = unique;
      this.touches = [];
    }
    if (this.traceByteLimited) {
      const estimatedBytes = utf8ByteLength(JSON.stringify(step)) + 1;
      if (this.traceBytes + estimatedBytes > this.limits.maxTraceBytes) {
        this.recording = false;
        this.markTruncated('traceBytes');
        if (this.steps.length === 0) this.pushSyntheticEnd();
        return;
      }
      this.traceBytes += estimatedBytes;
    }
    this.steps.push(step);
  }

  /** 记录一次数组元素访问，供渲染层高亮“当前走到哪一格/哪一格被修改”。 */
  private noteTouch(objId: ObjId, index: number, kind: 'read' | 'write'): void {
    if (!this.recording || this.touches.length >= 64) return;
    this.touches.push({ objId, at: [index], kind });
  }

  private snapshotFrame(frame: FrameState): Frame {
    const vars: FrameVar[] = [];
    if (frame.depth === 0) {
      for (const name of this.globalOrder) {
        const cell = this.globals.get(name);
        if (!cell) continue;
        vars.push({ name, bindingId: this.ensureBindingId(cell), val: this.cellTraceValue(cell), scope: 'global', ...this.logicalFields(cell) });
      }
    }
    for (const name of frame.order) {
      for (let scopeIndex = frame.scopes.length - 1; scopeIndex >= 0; scopeIndex -= 1) {
        const cell = frame.scopes[scopeIndex]?.vars.get(name);
        if (!cell) continue;
        vars.push({
          name,
          bindingId: this.ensureBindingId(cell),
          val: this.cellTraceValue(cell),
          scope: cell.scope === 'param' ? 'param' : 'local',
          ...this.logicalFields(cell),
        });
      }
    }
    return {
      depth: frame.depth,
      fn: frame.name,
      line: Math.max(1, frame.line),
      file: frame.file,
      vars,
    };
  }

  /** 逻辑类型与逻辑长度的伴随绑定：只输出引擎确实记录过的元数据。 */
  private logicalFields(cell: Cell): { logicalType?: string; sizeBindingId?: string } {
    const fields: { logicalType?: string; sizeBindingId?: string } = {};
    if (cell.logicalType) fields.logicalType = cell.logicalType;
    if (cell.sizeCell) fields.sizeBindingId = this.ensureBindingId(cell.sizeCell);
    return fields;
  }

  private ensureBindingId(cell: Cell): string {
    if (!cell.bindingId) {
      if (cell.bindingKey) {
        const existing = this.bindingIds.get(cell.bindingKey);
        if (existing) {
          cell.bindingId = existing;
          return existing;
        }
      }
      this.bindingSeq += 1;
      cell.bindingId = `b${this.bindingSeq}`;
      if (cell.bindingKey) this.bindingIds.set(cell.bindingKey, cell.bindingId);
    }
    return cell.bindingId;
  }

  private bindingKey(frame: FrameState, file: string, line: number, name: string): string {
    return `${frame.activationId}:${file}:${line}:${name}`;
  }

  private cellTraceValue(cell: Cell): Val {
    if (cell.alias) {
      try {
        if (cell.alias.isValid && !cell.alias.isValid()) return { k: 'prim', t: 'ref', v: '<失效引用>' };
        return toTraceVal(cell.alias.peek ? cell.alias.peek() : cell.alias.get());
      } catch {
        return { k: 'prim', t: 'ref', v: '<失效引用>' };
      }
    }
    try {
      const value = this.readCell(cell);
      if (value.k === 'obj') return toTraceVal(value);
      if (cell.objId !== undefined) {
        const obj = this.heap.objects.get(cell.objId);
        if (obj && obj.scalar) return toTraceVal(obj.scalar);
      }
      return toTraceVal(value);
    } catch {
      return { k: 'prim', t: 'ref', v: '<失效引用>' };
    }
  }

  private emit(text: string): void {
    if (!text) return;
    const totalBytes = utf8ByteLength(text);
    const remaining = this.limits.maxOutputBytes - this.outputBytes;
    if (totalBytes > remaining) {
      let chunk = '';
      let used = 0;
      for (const ch of text) {
        const size = utf8ByteLength(ch);
        if (used + size > remaining) break;
        chunk += ch;
        used += size;
      }
      this.markTruncated('output');
      this.outputTruncated = true;
      this.outputBytes = this.limits.maxOutputBytes;
      this.finalOutput += chunk;
      if (this.recording && chunk) this.outBuf += chunk;
      return;
    }
    this.outputBytes += totalBytes;
    this.finalOutput += text;
    if (this.recording) this.outBuf += text;
  }

  // =========================================================================
  // 作用域 / 变量
  // =========================================================================

  private pushScope(frame: FrameState): Scope {
    const scope: Scope = { vars: new Map(), objIds: [] };
    frame.scopes.push(scope);
    return scope;
  }

  private popScope(frame: FrameState, destroy: boolean): void {
    const scope = frame.scopes.pop();
    if (!scope) return;
    if (destroy) {
      for (const id of scope.objIds) this.heap.destroyIfAlive(id);
    }
  }

  private trackObject(id: ObjId, frame: FrameState | null): void {
    if (!frame) return;
    const scope = frame.scopes[frame.scopes.length - 1];
    scope?.objIds.push(id);
    frame.objIds.push(id);
  }

  private lookupLocal(frame: FrameState, name: string): Cell | undefined {
    for (let i = frame.scopes.length - 1; i >= 0; i -= 1) {
      const cell = frame.scopes[i].vars.get(name);
      if (cell) return cell;
    }
    return undefined;
  }

  private lookupCell(name: string, frame: FrameState | null): Cell | undefined {
    if (frame) {
      const local = this.lookupLocal(frame, name);
      if (local) return local;
    }
    return this.globals.get(name);
  }

  private readCell(cell: Cell): CValue {
    if (cell.alias) return cell.alias.get();
    if (cell.objId !== undefined) {
      const obj = this.heap.objects.get(cell.objId);
      if (obj && obj.scalar) return obj.scalar;
    }
    const value = cell.refObjId !== undefined
      ? this.refCellRuntimeValue(cell)
      : this.vectorCellRuntimeValue(cell);
    if (cell.readonly && value.k === 'obj') return objValue(value.id, value.t, true);
    return value;
  }

  private vectorCellRuntimeValue(cell: Cell): CValue {
    if (cell.type.kind !== 'vector' || cell.value.k !== 'obj') return cell.value;
    const obj = this.heap.get(cell.value.id, { file: this.lastFile, line: this.lastLine });
    if (obj.rowIds) {
      return objValue(cell.value.id, { ...cell.type, dims: [obj.rowIds.length] });
    }
    if (obj.rowOf !== undefined) {
      return objValue(cell.value.id, { ...cell.type, base: { kind: 'int' }, dims: [obj.rowLength ?? 0] });
    }
    const type = { ...cell.type, base: this.vectorLeafBase(cell.type), dims: obj.dims ? [...obj.dims] : [] };
    return objValue(cell.value.id, type);
  }

  private refCellRuntimeValue(cell: Cell): CValue {
    if (cell.refObjId === undefined) return cell.value;
    const obj = this.heap.get(cell.refObjId, { file: this.lastFile, line: this.lastLine });
    if (obj.rowIds && cell.type.kind === 'vector') {
      return objValue(cell.refObjId, { ...cell.type, dims: [obj.rowIds.length] });
    }
    if (obj.rowOf !== undefined && cell.type.kind === 'vector') {
      return objValue(cell.refObjId, { ...cell.type, base: { kind: 'int' }, dims: [obj.rowLength ?? 0] });
    }
    const type = cell.type.kind === 'vector'
      ? { ...cell.type, base: this.vectorLeafBase(cell.type), dims: obj.dims ? [...obj.dims] : [] }
      : cell.type;
    return objValue(cell.refObjId, type);
  }

  private writeCell(cell: Cell, value: CValue): void {
    if (cell.readonly) {
      fail(this.lastFile, this.lastLine, `不能修改 const 引用 ${cell.name}`, 'const 引用只读。');
    }
    if (cell.alias) {
      cell.alias.set(value);
      return;
    }
    if (cell.refObjId !== undefined) {
      if (value.k !== 'obj') {
        fail(this.lastFile, this.lastLine, `引用参数 ${cell.name} 需要 vector 值`, '请检查赋值表达式。');
      }
      this.requireVectorValue(value, cell.type, this.lastFile, this.lastLine, `引用参数 ${cell.name} 赋值`);
      const dst = this.heap.get(cell.refObjId, { file: this.lastFile, line: this.lastLine });
      const src = this.heap.get(value.id, { file: this.lastFile, line: this.lastLine });
      if (dst.parentMatrixId !== undefined) {
        const parent = this.heap.get(dst.parentMatrixId, { file: this.lastFile, line: this.lastLine });
        const extra = (src.elems?.length ?? 0) - (dst.elems?.length ?? 0);
        this.checkMatrixElementBudget(parent, extra, { file: this.lastFile, line: this.lastLine });
      }
      this.heap.copyVectorInto(dst, src, { file: this.lastFile, line: this.lastLine });
      if (value.id !== cell.refObjId) this.heap.destroyIfAlive(value.id);
      cell.value = this.refCellRuntimeValue(cell);
      return;
    }
    if (
      cell.type.kind === 'vector' &&
      cell.value.k === 'obj' &&
      this.heap.get(cell.value.id, { file: this.lastFile, line: this.lastLine }).rowOf !== undefined
    ) {
      fail(this.lastFile, this.lastLine, '行视图不支持整体赋值', '行整体赋值/长度变化留到 D3。');
    }
    if (
      cell.type.kind === 'vector' &&
      value.k === 'obj' &&
      cell.value.k === 'obj' &&
      cell.value.id !== value.id
    ) {
      this.requireVectorValue(value, cell.type, this.lastFile, this.lastLine, `vector ${cell.name} 赋值`);
      const dst = this.heap.get(cell.value.id, { file: this.lastFile, line: this.lastLine });
      const src = this.heap.get(value.id, { file: this.lastFile, line: this.lastLine });
      this.heap.copyVectorInto(dst, src, { file: this.lastFile, line: this.lastLine });
      this.heap.destroyIfAlive(value.id);
      return;
    }
    cell.value = value;
    if (cell.objId !== undefined) {
      const obj = this.heap.objects.get(cell.objId);
      if (obj && obj.scalar) this.heap.writeScalar(obj, value, { file: this.lastFile, line: this.lastLine });
    }
  }

  private addressOfCell(cell: Cell, frame: FrameState | null): PtrValue {
    if (cell.alias) {
      const pointer = cell.alias.address();
      if (cell.readonly && !pointer.readonly) pointer.readonly = true;
      return pointer;
    }
    const value = this.readCell(cell);
    if (cell.refObjId !== undefined) return makePtr(cell.refObjId, 0, cell.type, undefined, cell.readonly);
    if (cell.type.kind === 'array' || cell.type.kind === 'struct') {
      if (value.k !== 'obj') fail(this.lastFile, this.lastLine, '变量缺少对象', '这通常是解释器内部错误。');
      return makePtr(value.id, 0, cell.type);
    }
    if (cell.objId !== undefined) return makePtr(cell.objId, 0, cell.type);
    const frameDepth = cell.scope === 'global' || cell.staticCell ? -1 : (frame?.depth ?? -1);
    const ref = this.heap.createScalar(cell.type, value, {
      frameDepth,
      isHeap: false,
      loc: { file: this.lastFile, line: this.lastLine },
    });
    if (ref.k !== 'obj') fail(this.lastFile, this.lastLine, '创建标量对象失败', '这通常是解释器内部错误。');
    cell.objId = ref.id;
    if (!cell.staticCell && cell.scope !== 'global') {
      if (cell.scopeRef) cell.scopeRef.objIds.push(ref.id);
      if (frame) frame.objIds.push(ref.id);
    }
    return makePtr(ref.id, 0, cell.type);
  }

  private buildCell(decl: VarDecl, frame: FrameState | null, frameDepth: number): Cell {
    const type = decl.type;
    const loc = { file: decl.file, line: decl.line };
    if (decl.isRef) {
      if (!decl.init) fail(decl.file, decl.line, '引用声明缺少初始化', '引用必须绑定到已有对象或元素。');
      const lv = this.resolveLValue(decl.init, frame);
      const lvValue = lv.get();
      if (lvValue.k === 'obj' && lvValue.t.kind === 'vector' && (type.kind === 'vector' || decl.isAuto)) {
        const targetType = decl.isAuto ? lvValue.t : type;
        this.requireVectorValue(lvValue, targetType, decl.file, decl.line, 'vector 引用');
        const effectiveConst = decl.isAuto ? Boolean(type.isConst || lvValue.readonly) : Boolean(type.isConst);
        if (!effectiveConst && lvValue.readonly) {
          fail(decl.file, decl.line, '不能把 const vector 绑定到非 const 引用', '请加 const。');
        }
        return {
          name: decl.name,
          type: targetType,
          value: lvValue,
          refObjId: lvValue.id,
          scope: 'local',
          readonly: effectiveConst,
        };
      }
      if (type.kind === 'vector') {
        fail(decl.file, decl.line, 'vector 引用需要绑定到 vector 对象', '请传入或声明一个可引用的 vector。');
      }
      const targetType = decl.isAuto ? lv.type : type;
      if (!decl.isAuto && typeName(lv.type) !== typeName(type)) {
        fail(decl.file, decl.line, `引用类型不匹配：${typeName(type)} 不能绑定 ${typeName(lv.type)}`, '请检查声明与初始化表达式。');
      }
      const effectiveConst = decl.isAuto ? Boolean(type.isConst || lv.readonly) : Boolean(type.isConst);
      if (lv.readonly && !effectiveConst) {
        fail(decl.file, decl.line, '不能把 const 元素绑定到非 const 引用', '请加 const。');
      }
      return {
        name: decl.name,
        type: targetType,
        value: lvValue,
        alias: lv,
        scope: 'local',
        readonly: effectiveConst,
      };
    }
    if (type.kind === 'vector') {
      const value = this.buildVectorValue(type, decl.init, frame, loc, frameDepth);
      const cell: Cell = { name: decl.name, type, value, scope: 'local', readonly: Boolean(type.isConst) };
      if (value.k === 'obj' && frame && frameDepth >= 0) this.trackObject(value.id, frame);
      return cell;
    }
    if (type.kind === 'array' || type.kind === 'struct') {
      const value = this.heap.allocateVariable(type, {
        frameDepth,
        isHeap: false,
        loc,
      });
      if (value.k !== 'obj') fail(decl.file, decl.line, '聚合类型初始化失败', '请检查声明。');
      if (decl.init) this.initializeAggregate(value.id, type, decl.init, frame);
      const cell: Cell = { name: decl.name, type, value, scope: 'local' };
      if (frame && frameDepth >= 0) this.trackObject(value.id, frame);
      return cell;
    }
    let value = defaultValue(type);
    if (decl.init) {
      value = convertValue(this.evalExpr(decl.init, frame), type, decl.file, decl.line);
    }
    const cell: Cell = { name: decl.name, type, value, scope: 'local' };
    if (decl.storage === 'static') cell.scope = 'local';
    return cell;
  }

  private declareVariable(decl: VarDecl, frame: FrameState): void {
    const top = frame.scopes[frame.scopes.length - 1];
    if (!top) fail(decl.file, decl.line, '当前没有可用作用域', '这通常是解释器内部错误。');
    if (decl.storage === 'static') {
      const key = `${frame.name}#${decl.name}`;
      let cell = this.staticCells.get(key);
      if (!cell) {
        cell = this.buildCell(decl, frame, -1);
        cell.scope = 'local';
        cell.staticCell = true;
        this.staticCells.set(key, cell);
      }
      top.vars.set(decl.name, cell);
      if (!frame.order.includes(decl.name)) frame.order.push(decl.name);
      return;
    }
    const cell = this.buildCell(decl, frame, frame.depth);
    cell.scope = 'local';
    cell.bindingKey = this.bindingKey(frame, decl.file, decl.line, decl.name);
    cell.scopeRef = top;
    top.vars.set(decl.name, cell);
    if (!frame.order.includes(decl.name)) frame.order.push(decl.name);
    this.applyLogicalType(decl, top.vars);
  }

  private initializeAggregate(objId: ObjId, type: CType, init: Expr, frame: FrameState | null): void {
    if (type.kind === 'array') this.fillArray(objId, type, init, frame);
    else if (type.kind === 'struct') this.fillStruct(objId, type, init, frame);
  }

  private vectorDims(type: CType): number[] {
    return type.base?.kind === 'vector' ? [0, 0] : [0];
  }

  private vectorLeafBase(type: CType): CType {
    let base = type.base ?? { kind: 'int' as const };
    while (base.kind === 'vector') base = base.base ?? { kind: 'int' };
    return base;
  }

  private requireVectorValue(value: CValue, expected: CType, file: string, line: number, purpose: string): Extract<CValue, { k: 'obj' }> {
    if (value.k !== 'obj') {
      fail(file, line, `${purpose}需要 vector 值`, `请检查表达式类型。`);
    }
    if (value.t.kind !== 'vector') {
      fail(file, line, `${purpose}需要 ${typeName(expected)}，实际是 ${typeName(value.t)}`, 'vector 类型不匹配。');
    }
    if (typeName(value.t) !== typeName(expected)) {
      fail(file, line, `${purpose}需要 ${typeName(expected)}，实际是 ${typeName(value.t)}`, 'vector 的元素类型或嵌套层级不一致。');
    }
    return value as Extract<CValue, { k: 'obj' }>;
  }

  private checkVectorShape(rows: number, cols: number, file: string, line: number): void {
    const total = Math.max(0, rows) * Math.max(0, cols);
    if (total > 10000) {
      fail(file, line, 'vector 元素总数超过 10000', '请缩小教学样例；更大规模请使用真实编译运行。');
    }
  }

  private checkMatrixElementBudget(outer: HeapObject, extra: number, loc: HeapLoc): void {
    if (!outer.rowIds) return;
    let total = 0;
    for (const rowId of outer.rowIds) {
      const row = this.heap.objects.get(rowId);
      total += row?.elems?.length ?? 0;
    }
    if (total + extra > 10000) {
      fail(loc.file, loc.line, '二维 vector 元素总数超过 10000', '元素预算按各行真实长度求和。');
    }
  }

  private vectorFill(type: CType, value: CValue | undefined): CValue {
    const base = type.base ?? { kind: 'int' as const };
    return value === undefined ? defaultValue(base) : convertValue(value, base, this.lastFile, this.lastLine);
  }

  private buildVectorValue(
    type: CType,
    init: Expr | undefined,
    frame: FrameState | null,
    loc: HeapLoc,
    frameDepth: number,
  ): CValue {
    const is2d = type.base?.kind === 'vector';
    const options = { frameDepth, isHeap: false, loc };
    const runtimeType = (dims: number[]): CType => ({ ...type, base: this.vectorLeafBase(type), dims });
    if (!init) {
      const dims = this.vectorDims(type);
      return this.heap.allocateVector(runtimeType(dims), dims, defaultValue(type.base ?? { kind: 'int' }), options);
    }
    if (init.t === 'vectorConstruct') {
      if (init.args.length === 0) {
        const dims = this.vectorDims(type);
        return this.heap.allocateVector(runtimeType(dims), dims, defaultValue(type.base ?? { kind: 'int' }), options);
      }
      const n = intOf(this.evalExpr(init.args[0], frame), init.file, init.line);
      if (n < 0) fail(init.file, init.line, 'vector 大小不能为负数', '请检查构造参数。');
      if (!is2d) {
        const fill = this.vectorFill(type, init.args[1] ? this.evalExpr(init.args[1], frame) : undefined);
        this.checkVectorShape(1, n, init.file, init.line);
        const dims = [n];
        return this.heap.allocateVector(runtimeType(dims), dims, fill, options);
      }
      let m = 0;
      const inner = init.args[1];
      let rowValues: CValue[] = [];
      if (inner) {
        const innerRaw = this.evalExpr(inner, frame);
        const innerValue = this.requireVectorValue(innerRaw, type.base ?? { kind: 'vector', base: { kind: 'int' } }, inner.file, inner.line, '二维 vector 行初值');
        const row = this.heap.get(innerValue.id, { file: inner.file, line: inner.line });
        if (row.kind !== 'vector' || !row.elems) {
          fail(inner.file, inner.line, '二维 vector 需要 vector<int> 行初值', '例如 vector<vector<int>> dp(n, vector<int>(m, 0))。');
        }
        rowValues = row.elems;
        m = rowValues.length;
      }
      const dims = [n, m];
      this.checkVectorShape(n, m, init.file, init.line);
      return this.heap.allocateMatrixRows(type, n, rowValues, options);
    }
    if (init.t === 'initList') {
      if (is2d) fail(init.file, init.line, '暂不支持二维 vector 的嵌套花括号初始化', '请使用 vector<vector<int>> dp(n, vector<int>(m, 0))。');
      const base = type.base ?? { kind: 'int' as const };
      const values = init.items.map((item) => convertValue(this.evalExpr(item, frame), base, item.file, item.line));
      this.checkVectorShape(1, values.length, init.file, init.line);
      const dims = [values.length];
      const value = this.heap.allocateVector(runtimeType(dims), dims, defaultValue(base), options);
      if (value.k !== 'obj') fail(init.file, init.line, 'vector 初始化失败', '请检查初始化列表。');
      const obj = this.heap.get(value.id, loc);
      obj.elems = values;
      this.heap.touch(obj);
      return value;
    }
    const source = this.evalExpr(init, frame);
    this.requireVectorValue(source, type, init.file, init.line, 'vector 复制');
    const cloned = this.heap.cloneObjectTree(source, frameDepth, { file: init.file, line: init.line });
    return cloned;
  }

  private flattenInit(expr: Expr): Expr[] {
    if (expr.t === 'initList') {
      const result: Expr[] = [];
      for (const item of expr.items) result.push(...this.flattenInit(item));
      return result;
    }
    return [expr];
  }

  private fillArray(objId: ObjId, type: CType, init: Expr, frame: FrameState | null): void {
    const obj = this.heap.get(objId);
    const base = type.base ?? { kind: 'int' as const };
    const loc = { file: this.lastFile, line: this.lastLine };
    if (init.t === 'str' && base.kind === 'char') {
      const text = init.value;
      const count = obj.elems?.length ?? 0;
      for (let i = 0; i < count; i += 1) {
        if (obj.elems) obj.elems[i] = num(i < text.length ? text.charCodeAt(i) & 0xff : 0, { kind: 'char' });
      }
      obj.kind = 'string';
      this.heap.touch(obj);
      return;
    }
    if (init.t === 'initList') {
      const dims = type.dims ?? [];
      if (base.kind === 'char' && dims.length === 2 && init.items.length > 0 && init.items.every((item) => item.t === 'str')) {
        const rowLen = Math.max(0, dims[dims.length - 1]);
        for (let row = 0; row < init.items.length && row < dims[0]; row += 1) {
          const item = init.items[row];
          const text = item.t === 'str' ? item.value : '';
          for (let col = 0; col < rowLen; col += 1) {
            const index = row * rowLen + col;
            if (obj.elems && index < obj.elems.length) {
              obj.elems[index] = num(col < text.length ? text.charCodeAt(col) & 0xff : 0, { kind: 'char' });
            }
          }
        }
        this.heap.touch(obj);
        return;
      }
      if (base.kind === 'struct' && (type.dims?.length ?? 1) === 1) {
        const items = init.items;
        for (let i = 0; i < items.length && obj.elems && i < obj.elems.length; i += 1) {
          const element = obj.elems[i];
          if (element.k !== 'obj') continue;
          const item = items[i];
          if (item.t === 'initList') this.fillStruct(element.id, base, item, frame);
          else {
            const source = this.evalExpr(item, frame);
            if (source.k !== 'obj') fail(item.file, item.line, '结构体数组初始化需要结构体值', '请使用嵌套的 { ... }。');
            this.heap.copyStructInto(this.heap.get(element.id), this.heap.get(source.id), loc);
          }
        }
        this.heap.touch(obj);
        return;
      }
      const flat = this.flattenInit(init);
      for (let i = 0; i < flat.length && obj.elems && i < obj.elems.length; i += 1) {
        const item = flat[i];
        if (item.t === 'initList') {
          fail(item.file, item.line, '数组初始化嵌套层数过多', '请检查 { } 的层数与数组维度是否一致。');
        }
        const value = convertValue(this.evalExpr(item, frame), base, item.file, item.line);
        if (obj.elems) obj.elems[i] = value;
      }
      this.heap.touch(obj);
      return;
    }
    const value = this.evalExpr(init, frame);
    if (value.k === 'obj') {
      const source = this.heap.get(value.id);
      this.heap.copyStructInto(obj, source, loc);
      return;
    }
    fail(init.file, init.line, '数组不能用单个值初始化', '请使用 { ... } 列表或字符串字面量。');
  }

  private fillStruct(objId: ObjId, type: CType, init: Expr, frame: FrameState | null): void {
    const obj = this.heap.get(objId);
    const def = type.struct;
    if (!def) return;
    const loc = { file: this.lastFile, line: this.lastLine };
    if (init.t !== 'initList') {
      const value = this.evalExpr(init, frame);
      if (value.k !== 'obj') fail(init.file, init.line, '结构体初始化需要同类型的结构体值', '请检查赋值两侧类型。');
      this.heap.copyStructInto(obj, this.heap.get(value.id), loc);
      return;
    }
    for (let i = 0; i < def.fields.length; i += 1) {
      const field = def.fields[i];
      const item = init.items[i];
      if (!item) break;
      const current = obj.fields?.get(field.name);
      if (!current) continue;
      if (field.type.kind === 'struct') {
        if (current.k !== 'obj') continue;
        if (item.t === 'initList') this.fillStruct(current.id, field.type, item, frame);
        else {
          const value = this.evalExpr(item, frame);
          if (value.k !== 'obj') fail(item.file, item.line, '结构体字段初始化类型不符', '请使用嵌套的 { ... }。');
          this.heap.copyStructInto(this.heap.get(current.id), this.heap.get(value.id), loc);
        }
        continue;
      }
      if (field.type.kind === 'array') {
        if (current.k !== 'obj') continue;
        if (item.t === 'initList' || item.t === 'str') this.fillArray(current.id, field.type, item, frame);
        else fail(item.file, item.line, '数组成员初始化需要用 { ... } 或字符串', '请检查结构体初始化列表。');
        continue;
      }
      const value = convertValue(this.evalExpr(item, frame), field.type, item.file, item.line);
      obj.fields?.set(field.name, value);
    }
    this.heap.touch(obj);
  }

  // =========================================================================
  // 语句
  // =========================================================================

  private execBlock(block: BlockStmt, frame: FrameState, keepScope = false): Flow {
    const scope = this.pushScope(frame);
    try {
      for (const item of block.items) {
        const flow = this.execStmt(item, frame);
        if (flow.t !== 'normal') return flow;
      }
      return NORMAL;
    } finally {
      if (!keepScope) this.popScope(frame, true);
    }
  }

  private execStmt(stmt: Stmt, frame: FrameState): Flow {
    if (stmt.t === 'empty') return NORMAL;
    if (stmt.t === 'block') return this.execBlock(stmt, frame);
    frame.line = stmt.line;
    frame.file = stmt.file;
    this.lastFile = stmt.file;
    this.lastLine = stmt.line;
    this.tick();
    switch (stmt.t) {
      case 'decl':
        this.record('line', stmt.file, stmt.line);
        for (const decl of stmt.decls) this.declareVariable(decl, frame);
        return NORMAL;
      case 'expr': {
        this.record('line', stmt.file, stmt.line, containsWrite(stmt.expr) ? 'write' : containsCompare(stmt.expr) ? 'compare' : undefined);
        if (stmt.expr) this.evalExpr(stmt.expr, frame);
        return NORMAL;
      }
      case 'if': {
        this.record('line', stmt.file, stmt.line, containsCompare(stmt.cond) ? 'compare' : undefined);
        const cond = boolOf(this.evalExpr(stmt.cond, frame), stmt.file, stmt.line);
        if (cond) return this.execStmt(stmt.then, frame);
        if (stmt.otherwise) return this.execStmt(stmt.otherwise, frame);
        return NORMAL;
      }
      case 'while':
        return this.execWhile(stmt, frame);
      case 'do':
        return this.execDoWhile(stmt, frame);
      case 'for':
        return this.execFor(stmt, frame);
      case 'rangeFor':
        return this.execRangeFor(stmt, frame);
      case 'switch':
        return this.execSwitch(stmt, frame);
      case 'break':
        this.record('line', stmt.file, stmt.line);
        return { t: 'break' };
      case 'continue':
        this.record('line', stmt.file, stmt.line);
        return { t: 'continue' };
      case 'return': {
        this.record('line', stmt.file, stmt.line);
        if (!stmt.expr) return { t: 'return', value: VOID_VALUE };
        const value = this.evalExpr(stmt.expr, frame);
        return { t: 'return', value };
      }
      default:
        return NORMAL;
    }
  }

  private execWhile(stmt: Extract<Stmt, { t: 'while' }>, frame: FrameState): Flow {
    const inferred = containsCompare(stmt.cond) ? ('compare' as const) : undefined;
    for (;;) {
      this.tick();
      frame.line = stmt.line;
      frame.file = stmt.file;
      this.lastFile = stmt.file;
      this.lastLine = stmt.line;
      this.record('line', stmt.file, stmt.line, inferred);
      const cond = boolOf(this.evalExpr(stmt.cond, frame), stmt.file, stmt.line);
      if (!cond) return NORMAL;
      const flow = this.execStmt(stmt.body, frame);
      if (flow.t === 'break') return NORMAL;
      if (flow.t === 'return') return flow;
      // continue 继续下一轮
    }
  }

  private execDoWhile(stmt: Extract<Stmt, { t: 'do' }>, frame: FrameState): Flow {
    const inferred = containsCompare(stmt.cond) ? ('compare' as const) : undefined;
    for (;;) {
      this.tick();
      frame.line = stmt.line;
      frame.file = stmt.file;
      this.lastFile = stmt.file;
      this.lastLine = stmt.line;
      this.record('line', stmt.file, stmt.line, inferred);
      const flow = this.execStmt(stmt.body, frame);
      if (flow.t === 'return') return flow;
      if (flow.t === 'break') return NORMAL;
      frame.line = stmt.line;
      frame.file = stmt.file;
      const cond = boolOf(this.evalExpr(stmt.cond, frame), stmt.file, stmt.line);
      if (!cond) return NORMAL;
    }
  }

  private execFor(stmt: Extract<Stmt, { t: 'for' }>, frame: FrameState): Flow {
    const inferred = containsCompare(stmt.cond) ? ('compare' as const) : undefined;
    this.pushScope(frame);
    try {
      frame.line = stmt.line;
      frame.file = stmt.file;
      if (stmt.init) {
        if (stmt.init.t === 'decl') {
          for (const decl of stmt.init.decls) this.declareVariable(decl, frame);
        } else if (stmt.init.t === 'expr' && stmt.init.expr) {
          this.evalExpr(stmt.init.expr, frame);
        }
      }
      for (;;) {
        this.tick();
        frame.line = stmt.line;
        frame.file = stmt.file;
        this.lastFile = stmt.file;
        this.lastLine = stmt.line;
        this.record('line', stmt.file, stmt.line, inferred);
        if (stmt.cond && !boolOf(this.evalExpr(stmt.cond, frame), stmt.file, stmt.line)) return NORMAL;
        const flow = this.execStmt(stmt.body, frame);
        if (flow.t === 'break') return NORMAL;
        if (flow.t === 'return') return flow;
        if (stmt.step) {
          frame.line = stmt.line;
          frame.file = stmt.file;
          this.evalExpr(stmt.step, frame);
        }
      }
    } finally {
      this.popScope(frame, true);
    }
  }

  private execRangeFor(stmt: Extract<Stmt, { t: 'rangeFor' }>, frame: FrameState): Flow {
    this.record('line', stmt.file, stmt.line, containsCompare(stmt.range) ? 'compare' : undefined);
    const raw = this.evalExpr(stmt.range, frame);
    if (raw.k !== 'obj') {
      fail(stmt.file, stmt.line, 'range-for 需要 vector 或数组', '当前仅支持 vector<int> 的一维 range-for。');
    }
    const obj = this.heap.get(raw.id, { file: stmt.file, line: stmt.line });
    if (obj.rowOf !== undefined) return this.execRowViewRange(stmt, raw, obj, frame);
    if ((raw.t.dims ?? []).length >= 2 || raw.t.base?.kind === 'vector') {
      return this.execMatrixRowRange(stmt, raw, obj, frame);
    }
    if (!obj.elems) fail(stmt.file, stmt.line, 'range-for 对象没有元素', '请检查容器。');
    const elementType = raw.t.base ?? { kind: 'int' as const };
    const iterationLength = obj.elems.length;
    for (let i = 0; i < iterationLength; i += 1) {
      if (obj.elems.length !== iterationLength) {
        fail(stmt.file, stmt.line, 'range-for 期间改变了 vector 大小', '当前只支持不改变 size 的遍历；结构修改请单独写。');
      }
      const current = obj.elems[i];
      const scope = this.pushScope(frame);
      const cell: Cell = {
        name: stmt.declName,
        type: elementType,
        value: current,
        scope: 'local',
        scopeRef: scope,
        readonly: stmt.isConst,
        bindingKey: this.bindingKey(frame, stmt.file, stmt.line, stmt.declName),
      };
      if (stmt.isRef) {
        const value = raw.k === 'obj' ? raw : null;
        if (!value) fail(stmt.file, stmt.line, 'range-for 引用绑定失败', '请检查容器。');
        cell.alias = this.indexLValue(value, i, stmt.file, stmt.line);
      }
      scope.vars.set(stmt.declName, cell);
      if (!frame.order.includes(stmt.declName)) frame.order.push(stmt.declName);
      try {
        const flow = this.execStmt(stmt.body, frame);
        if (flow.t === 'break') return NORMAL;
        if (flow.t === 'return') return flow;
      } finally {
        this.popScope(frame, true);
      }
    }
    return NORMAL;
  }

  private execMatrixRowRange(stmt: Extract<Stmt, { t: 'rangeFor' }>, raw: Extract<CValue, { k: 'obj' }>, obj: HeapObject, frame: FrameState): Flow {
    if (obj.rowIds) {
      const rowType: CType = { kind: 'vector', base: obj.elemType ?? { kind: 'int' } };
      for (let rowIndex = 0; rowIndex < obj.rowIds.length; rowIndex += 1) {
        const rowId = obj.rowIds[rowIndex];
        const loc = { file: stmt.file, line: stmt.line };
        const source = this.heap.get(rowId, loc);
        const scope = this.pushScope(frame);
        const value = stmt.isRef
          ? objValue(rowId, { ...rowType, dims: [source.elems?.length ?? 0] })
          : this.heap.cloneObjectTree(objValue(rowId, { ...rowType, dims: [source.elems?.length ?? 0] }), frame.depth, loc);
        if (!stmt.isRef && value.k === 'obj') this.trackObject(value.id, frame);
        const cell: Cell = {
          name: stmt.declName,
          type: { ...rowType, dims: [source.elems?.length ?? 0] },
          value,
          scope: 'local',
          scopeRef: scope,
          readonly: Boolean(stmt.isConst || (stmt.isRef && raw.readonly)),
          bindingKey: this.bindingKey(frame, stmt.file, stmt.line, stmt.declName),
        };
        scope.vars.set(stmt.declName, cell);
        if (!frame.order.includes(stmt.declName)) frame.order.push(stmt.declName);
        try {
          const flow = this.execStmt(stmt.body, frame);
          if (flow.t === 'break') return NORMAL;
          if (flow.t === 'return') return flow;
        } finally {
          this.popScope(frame, true);
        }
      }
      return NORMAL;
    }
    const rows = obj.dims?.[0] ?? 0;
    const cols = obj.dims?.[1] ?? 0;
    const rowType: CType = { kind: 'vector', base: { kind: 'int' } };
    for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
      const loc = { file: stmt.file, line: stmt.line };
      const scope = this.pushScope(frame);
      const value = stmt.isRef
        ? this.heap.createRowView(obj.id, rowIndex, cols, frame.depth, loc)
        : this.heap.cloneRow(obj.id, rowIndex, cols, frame.depth, loc);
      if (value.k === 'obj') this.trackObject(value.id, frame);
      const cell: Cell = {
        name: stmt.declName,
        type: rowType,
        value,
        scope: 'local',
        scopeRef: scope,
        readonly: Boolean(stmt.isConst || (stmt.isRef && raw.readonly)),
        bindingKey: this.bindingKey(frame, stmt.file, stmt.line, stmt.declName),
      };
      scope.vars.set(stmt.declName, cell);
      if (!frame.order.includes(stmt.declName)) frame.order.push(stmt.declName);
      try {
        const flow = this.execStmt(stmt.body, frame);
        if (flow.t === 'break') return NORMAL;
        if (flow.t === 'return') return flow;
      } finally {
        this.popScope(frame, true);
      }
    }
    return NORMAL;
  }

  private execRowViewRange(stmt: Extract<Stmt, { t: 'rangeFor' }>, raw: Extract<CValue, { k: 'obj' }>, obj: HeapObject, frame: FrameState): Flow {
    if (obj.rowOf === undefined || obj.rowIndex === undefined || obj.rowLength === undefined) {
      fail(stmt.file, stmt.line, '行视图缺少父矩阵信息', '这通常是解释器内部错误。');
    }
    const parent = this.heap.get(obj.rowOf, { file: stmt.file, line: stmt.line });
    if ((parent.shapeVersion ?? 0) !== (obj.rowShapeVersion ?? 0)) {
      fail(stmt.file, stmt.line, '行视图已失效：父矩阵结构已改变', '行遍历期间不能改变矩阵结构。');
    }
    const cols = parent.dims?.[1] ?? obj.rowLength;
    const baseIndex = obj.rowIndex * cols;
    const elementType = { kind: 'int' as const };
    for (let index = 0; index < obj.rowLength; index += 1) {
      const scope = this.pushScope(frame);
      const current = parent.elems?.[baseIndex + index] ?? defaultValue(elementType);
      const cell: Cell = {
        name: stmt.declName,
        type: elementType,
        value: current,
        scope: 'local',
        scopeRef: scope,
        readonly: Boolean(stmt.isConst || (stmt.isRef && raw.readonly)),
        bindingKey: this.bindingKey(frame, stmt.file, stmt.line, stmt.declName),
      };
      if (stmt.isRef) cell.alias = this.indexLValue(raw, index, stmt.file, stmt.line);
      scope.vars.set(stmt.declName, cell);
      if (!frame.order.includes(stmt.declName)) frame.order.push(stmt.declName);
      try {
        const flow = this.execStmt(stmt.body, frame);
        if (flow.t === 'break') return NORMAL;
        if (flow.t === 'return') return flow;
      } finally {
        this.popScope(frame, true);
      }
    }
    return NORMAL;
  }

  private execSwitch(stmt: Extract<Stmt, { t: 'switch' }>, frame: FrameState): Flow {
    this.record('line', stmt.file, stmt.line);
    const disc = intOf(this.evalExpr(stmt.disc, frame), stmt.file, stmt.line);
    let start = -1;
    let defaultIndex = -1;
    for (let i = 0; i < stmt.groups.length; i += 1) {
      const group = stmt.groups[i];
      if (group.value === undefined) defaultIndex = i;
      else if (group.value === disc && start < 0) start = i;
    }
    if (start < 0) start = defaultIndex;
    if (start < 0) return NORMAL;
    this.pushScope(frame);
    try {
      for (let i = start; i < stmt.groups.length; i += 1) {
        for (const inner of stmt.groups[i].stmts) {
          if (inner.t === 'break') {
            frame.line = inner.line;
            frame.file = inner.file;
            this.record('line', inner.file, inner.line);
            return NORMAL;
          }
          const flow = this.execStmt(inner, frame);
          if (flow.t === 'break') return NORMAL;
          if (flow.t === 'return' || flow.t === 'continue') return flow;
        }
      }
      return NORMAL;
    } finally {
      this.popScope(frame, true);
    }
  }

  // =========================================================================
  // 函数调用
  // =========================================================================

  private callFunction(fn: FuncDef, args: CValue[], callLoc: HeapLoc): CValue {
    if (this.frames.length >= this.limits.maxDepth) {
      this.markTruncated('depth');
      throw new CError(
        {
          file: callLoc.file,
          line: callLoc.line,
          message: `调用深度超过上限（${this.limits.maxDepth}）`,
          hint: '请检查递归终止条件，或提高 limits.maxDepth。',
        },
        'depth',
      );
    }
    this.tick();
    const frame: FrameState = {
      name: fn.name,
      depth: this.frames.length,
      activationId: ++this.frameSeq,
      scopes: [],
      order: [],
      file: fn.file,
      line: fn.line,
      retType: fn.retType,
      objIds: [],
    };
    frame.scopes.push({ vars: new Map(), objIds: [] });
    this.frames.push(frame);
    const loc = { file: callLoc.file, line: callLoc.line };
    for (let i = 0; i < fn.params.length; i += 1) {
      const param = fn.params[i];
      const fallback = param.type.kind === 'vector' ? null : defaultValue(param.type);
      const raw = args[i] ?? fallback;
      if (!raw) fail(loc.file, loc.line, `函数参数 ${param.name} 缺少实参`, '请检查函数调用。');
      let value: CValue;
      let refObjId: ObjId | undefined;
      if (param.type.kind === 'vector') {
        if (raw.k !== 'obj') fail(loc.file, loc.line, `参数 ${param.name} 需要 vector 值`, '请检查函数调用。');
        this.requireVectorValue(raw, param.type, loc.file, loc.line, `参数 ${param.name}`);
        if (param.isRef && !param.type.isConst && raw.readonly) {
          fail(loc.file, loc.line, `参数 ${param.name} 不能把 const vector 绑定到非 const 引用`, '请去掉 const 或改用只读引用。');
        }
        if (param.isRef) {
          value = raw;
          refObjId = raw.id;
        } else {
          value = this.heap.cloneObjectTree(raw, frame.depth, loc);
          if (value.k === 'obj') this.trackObject(value.id, frame);
        }
      } else if (param.type.kind === 'struct') {
        if (raw.k !== 'obj') fail(loc.file, loc.line, `参数 ${param.name} 需要结构体值`, '请检查函数调用。');
        value = this.heap.cloneObjectTree(raw, frame.depth, loc);
        if (value.k === 'obj') this.trackObject(value.id, frame);
      } else {
        value = convertValue(raw, param.type, loc.file, loc.line);
      }
      const cell: Cell = {
        name: param.name,
        type: param.type,
        value,
        refObjId,
        scope: 'param',
        scopeRef: frame.scopes[0],
        readonly: Boolean(param.type.isConst && param.type.kind === 'vector'),
        bindingKey: `param:${frame.activationId}:${param.name}`,
      };
      frame.scopes[0].vars.set(param.name, cell);
      frame.order.push(param.name);
    }
    frame.line = fn.line;
    frame.file = fn.file;
    this.record('call', fn.file, fn.line);
    let flow: Flow;
    if (fn.body && fn.body.t === 'block') flow = this.execBlock(fn.body, frame, true);
    else if (fn.body) flow = this.execStmt(fn.body, frame);
    else flow = NORMAL;
    let rawReturn: CValue;
    if (flow.t === 'return') {
      rawReturn = flow.value;
    } else if (fn.retType.kind === 'void') {
      rawReturn = VOID_VALUE;
    } else if (fn.retType.kind === 'struct') {
      // C 允许非 void 函数走到末尾（值未定义）；这里返回零初始化的结构体，
      // 避免教学代码里漏写 return 时直接报错。
      rawReturn = this.heap.allocateVariable(fn.retType, {
        frameDepth: frame.depth,
        isHeap: false,
        loc,
      });
      if (rawReturn.k === 'obj') this.trackObject(rawReturn.id, frame);
    } else {
      rawReturn = defaultValue(fn.retType);
    }
    const result = this.convertReturnValue(rawReturn, fn.retType, frame, loc);
    frame.line = Math.max(1, frame.line);
    this.record('return', frame.file, frame.line);
    for (const id of frame.objIds) this.heap.destroyIfAlive(id);
    this.frames.pop();
    return result;
  }

  private convertReturnValue(value: CValue, retType: CType, frame: FrameState, loc: HeapLoc): CValue {
    if (retType.kind === 'void') return VOID_VALUE;
    if (retType.kind === 'vector') {
      this.requireVectorValue(value, retType, loc.file, loc.line, '函数返回');
      const callerDepth = Math.max(0, this.frames.length - 2);
      return this.heap.cloneObjectTree(value, callerDepth, loc);
    }
    if (retType.kind === 'struct') {
      if (value.k !== 'obj') fail(loc.file, loc.line, '函数返回结构体时缺少值', '请检查 return 语句。');
      const callerDepth = Math.max(0, this.frames.length - 2);
      return this.heap.cloneObjectTree(value, callerDepth, loc);
    }
    return convertValue(value, retType, loc.file, loc.line);
  }

  // =========================================================================
  // 表达式
  // =========================================================================

  private evalExpr(expr: Expr, frame: FrameState | null): CValue {
    this.lastFile = expr.file;
    this.lastLine = expr.line;
    const exprFile = expr.file;
    const exprLine = expr.line;
    switch (expr.t) {
      case 'num':
        return num(expr.value, expr.ctype);
      case 'str': {
        const cached = this.stringCache.get(expr);
        if (cached) return cached;
        const value = this.heap.createStringLiteral(expr.value);
        if (value.k === 'ptr') this.stringCache.set(expr, value);
        return value;
      }
      case 'ident': {
        const cell = this.lookupCell(expr.name, frame);
        if (cell) return this.readCell(cell);
        const fn = this.functions.get(expr.name);
        if (fn) return fnValue(expr.name);
        if (isBuiltin(expr.name)) return fnValue(expr.name);
        fail(expr.file, expr.line, `使用了未定义的标识符 ${expr.name}`, '请检查变量是否已声明、拼写是否正确。');
        break;
      }
      case 'unary':
        return this.evalUnary(expr, frame);
      case 'postfix':
        return this.evalPostfix(expr, frame);
      case 'binary':
        return this.evalBinary(expr, frame);
      case 'assign':
        return this.evalAssign(expr, frame);
      case 'cond': {
        const cond = boolOf(this.evalExpr(expr.cond, frame), expr.file, expr.line);
        return cond ? this.evalExpr(expr.then, frame) : this.evalExpr(expr.otherwise, frame);
      }
      case 'comma':
        this.evalExpr(expr.left, frame);
        return this.evalExpr(expr.right, frame);
      case 'call':
        return this.evalCall(expr, frame);
      case 'index': {
        const lv = this.resolveLValue(expr, frame);
        return this.readLValue(lv);
      }
      case 'member': {
        const lv = this.resolveLValue(expr, frame);
        return this.readLValue(lv);
      }
      case 'sizeofType':
        return num(sizeofType(expr.type), { kind: 'long', unsigned: true });
      case 'sizeofExpr':
        return num(sizeofType(this.staticType(expr.expr, frame)), { kind: 'long', unsigned: true });
      case 'cast':
        return this.castTo(this.evalExpr(expr.expr, frame), expr.type, expr.file, expr.line);
      case 'new':
        return this.evalNew(expr, frame);
      case 'delete':
        return this.evalDelete(expr, frame);
      case 'vectorConstruct':
        return this.buildVectorValue(expr.type, expr, frame, { file: expr.file, line: expr.line }, frame?.depth ?? -1);
      case 'initList':
        fail(expr.file, expr.line, '初始化列表只能出现在变量声明中', '请把 { ... } 赋给字符串、数组或 vector。');
        break;
      default:
        break;
    }
    fail(exprFile, exprLine, '无法求值的表达式', '请检查语法。');
  }

  private readLValue(lv: LValue): CValue {
    return lv.get();
  }

  private evalUnary(expr: Extract<Expr, { t: 'unary' }>, frame: FrameState | null): CValue {
    if (expr.op === '&') {
      return this.resolveLValue(expr.expr, frame).address();
    }
    if (expr.op === '*') {
      const pointer = this.asPointer(this.evalExpr(expr.expr, frame), expr.file, expr.line);
      if (pointer.id === null) fail(expr.file, expr.line, '空指针解引用', '请先让指针指向有效对象，或检查 malloc 是否成功。');
      const obj = this.heap.get(pointer.id, { file: expr.file, line: expr.line });
      if (pointer.field) return this.heap.readField(obj, pointer.field, { file: expr.file, line: expr.line });
      if (pointer.elem.kind === 'array') {
        const elem = arrayElemType(pointer.elem) ?? pointer.elem;
        return makePtr(pointer.id, pointer.off, elem);
      }
      if (pointer.elem.kind === 'struct') {
        const target = this.resolveStructObject(pointer, expr.file, expr.line);
        return objValue(target.id, pointer.elem);
      }
      const lv = this.pointerElementLValue(pointer.id, pointer.off, pointer.elem, expr.file, expr.line, Boolean(pointer.readonly), pointer.shapeVersion, pointer.rowCols);
      return this.readLValue(lv);
    }
    if (expr.op === 'pre++' || expr.op === 'pre--') {
      const lv = this.resolveLValue(expr.expr, frame);
      const current = this.readLValue(lv);
      const delta = expr.op === 'pre++' ? 1 : -1;
      const next = this.addToValue(current, delta, expr.file, expr.line);
      const converted = this.castTo(next, lv.type, expr.file, expr.line);
      lv.set(converted);
      return lv.get();
    }
    const value = this.evalExpr(expr.expr, frame);
    return applyUnary(expr.op, value, expr.file, expr.line);
  }

  private evalPostfix(expr: Extract<Expr, { t: 'postfix' }>, frame: FrameState | null): CValue {
    const lv = this.resolveLValue(expr.expr, frame);
    const current = this.readLValue(lv);
    const delta = expr.op === '++' ? 1 : -1;
    const next = this.addToValue(current, delta, expr.file, expr.line);
    lv.set(this.castTo(next, lv.type, expr.file, expr.line));
    return current;
  }

  private addToValue(value: CValue, delta: number, file: string, line: number): CValue {
    const one = num(delta, { kind: 'int' });
    return applyBinary('+', value, one, file, line);
  }

  private evalBinary(expr: Extract<Expr, { t: 'binary' }>, frame: FrameState | null): CValue {
    if (expr.op === '&&') {
      const left = boolOf(this.evalExpr(expr.left, frame), expr.file, expr.line);
      if (!left) return num(0, { kind: 'int' });
      return num(boolOf(this.evalExpr(expr.right, frame), expr.file, expr.line) ? 1 : 0, { kind: 'int' });
    }
    if (expr.op === '||') {
      const left = boolOf(this.evalExpr(expr.left, frame), expr.file, expr.line);
      if (left) return num(1, { kind: 'int' });
      return num(boolOf(this.evalExpr(expr.right, frame), expr.file, expr.line) ? 1 : 0, { kind: 'int' });
    }
    const left = this.decayValue(this.evalExpr(expr.left, frame));
    const right = this.decayValue(this.evalExpr(expr.right, frame));
    return applyBinary(expr.op, left, right, expr.file, expr.line);
  }

  private evalAssign(expr: Extract<Expr, { t: 'assign' }>, frame: FrameState | null): CValue {
    const lv = this.resolveLValue(expr.target, frame);
    if (!lv.assignable || lv.type.kind === 'array') {
      fail(expr.file, expr.line, '该表达式不能被赋值', '请检查赋值左侧是否是可修改的变量或数组元素。');
    }
    if (lv.rowView) {
      fail(expr.file, expr.line, '行视图不支持整体赋值', '行整体赋值/长度变化留到 D3。');
    }
    if (expr.op === '=') {
      if (lv.type.kind === 'vector') {
        const raw = this.buildVectorValue(lv.type, expr.value, frame, { file: expr.file, line: expr.line }, frame?.depth ?? -1);
        lv.set(raw);
        return lv.get();
      }
      const raw = this.evalExpr(expr.value, frame);
      if (lv.type.kind === 'ptr' && raw.k === 'ptr' && raw.readonly && !lv.type.base?.isConst) {
        fail(expr.file, expr.line, '不能把 const 元素地址赋给非 const 指针', '请使用 const 指针或去掉 const。');
      }
      if (lv.type.kind === 'struct') {
        const target = lv.get();
        if (target.k !== 'obj' || raw.k !== 'obj') {
          fail(expr.file, expr.line, '结构体赋值需要同类型结构体值', '请检查赋值两侧。');
        }
        this.heap.copyStructInto(this.heap.get(target.id), this.heap.get(raw.id), { file: expr.file, line: expr.line });
        return lv.get();
      }
      const value = this.castTo(raw, lv.type, expr.file, expr.line);
      lv.set(value);
      return value;
    }
    const op = expr.op.slice(0, -1) as import('./ast').BinaryOp;
    const current = this.readLValue(lv);
    const raw = this.evalExpr(expr.value, frame);
    const right = this.decayValue(raw);
    const computed = applyBinary(op, current, right, expr.file, expr.line);
    const converted = this.castTo(computed, lv.type, expr.file, expr.line);
    lv.set(converted);
    return converted;
  }

  private evalCall(expr: Extract<Expr, { t: 'call' }>, frame: FrameState | null): CValue {
    if (expr.callee.t === 'member') {
      return this.evalMemberCall(expr.callee, expr.args, frame);
    }
    if (expr.callee.t !== 'ident') {
      fail(expr.callee.file, expr.callee.line, '暂不支持函数指针调用', '请直接调用具名函数。');
    }
    const name = expr.callee.name;
    const fn = this.functions.get(name);
    if (fn && fn.body) {
      if (expr.args.length !== fn.params.length) {
        fail(
          expr.file,
          expr.line,
          `函数 ${name} 需要 ${fn.params.length} 个参数，实际传入 ${expr.args.length} 个`,
          '请检查调用处的参数个数。',
        );
      }
      const args = expr.args.map((arg) => this.evalExpr(arg, frame));
      return this.callFunction(fn, args, { file: expr.file, line: expr.line });
    }
    if (isBuiltin(name)) {
      const args = expr.args.map((arg) => this.evalExpr(arg, frame));
      return this.callBuiltin(name, args, expr.file, expr.line);
    }
    if (fn && !fn.body) fail(expr.file, expr.line, `函数 ${name} 只有声明没有定义`, '请补上函数体。');
    fail(expr.file, expr.line, `调用了未定义的函数 ${name}`, '请检查函数名拼写或是否忘记声明/定义。');
  }

  private sortVectorRange(args: CValue[], file: string, line: number): CValue {
    if (args.length < 2 || args.length > 3) {
      fail(file, line, 'sort 需要 begin/end 或 begin/end/比较器', '例如 sort(a.begin(), a.end())。');
    }
    const first = args[0];
    const last = args[1];
    if (first.k !== 'ptr' || last.k !== 'ptr' || first.id === null || last.id !== first.id) {
      fail(file, line, 'sort 当前只支持同一 vector 的 begin/end 区间', '请使用 a.begin(), a.end()。');
    }
    if (first.readonly || last.readonly) {
      fail(file, line, 'sort 不能修改 const vector', 'const 引用只读；请先复制到可修改的 vector。');
    }
    const obj = this.heap.get(first.id, { file, line });
    if (obj.kind !== 'vector' || !obj.elems) {
      fail(file, line, 'sort 当前只支持一维 vector<int>', '二维 vector 或非 vector 暂不支持。');
    }
    const elemSize = Math.max(1, sizeofType(first.elem));
    const start = Math.floor(first.off / elemSize);
    const end = Math.floor(last.off / elemSize);
    if (start < 0 || end > obj.elems.length || start > end) {
      fail(file, line, 'sort 区间无效', '请检查 begin()/end()。');
    }
    const cmp = args[2];
    let cmpFn: FuncDef | undefined;
    if (cmp) {
      if (cmp.k !== 'fn') fail(file, line, 'sort 当前只支持具名比较函数', '请先使用有名纯比较函数。');
      cmpFn = this.functions.get(cmp.name);
      if (!cmpFn?.body) fail(file, line, `找不到比较函数 ${cmp.name}`, '请检查函数名。');
    }
    const less = (a: CValue, b: CValue): boolean => {
      this.tick();
      if (cmpFn) return boolOf(this.callFunction(cmpFn, [a, b], { file, line }), file, line);
      return boolOf(applyBinary('<', this.decayValue(a), this.decayValue(b), file, line), file, line);
    };
    // 教学用稳定插入排序，体积小、事件明确；不是 libstdc++ 的内部实现。
    for (let i = start + 1; i < end; i += 1) {
      let j = i;
      while (j > start && less(obj.elems[j], obj.elems[j - 1])) {
        const tmp = obj.elems[j];
        obj.elems[j] = obj.elems[j - 1];
        obj.elems[j - 1] = tmp;
        j -= 1;
      }
    }
    this.heap.touch(obj);
    return VOID_VALUE;
  }

  private evalMemberCall(
    member: Extract<Expr, { t: 'member' }>,
    args: Expr[],
    frame: FrameState | null,
  ): CValue {
    // dp[i].size()：二维矩阵的行视图只提供 size/empty。
    if (member.base.t === 'index' && (member.name === 'size' || member.name === 'empty')) {
      const parent = this.evalExpr(member.base.base, frame);
      if (parent.k === 'obj' && (parent.t.kind === 'vector' || parent.t.kind === 'array') && (parent.t.dims?.length ?? 0) >= 2) {
        const index = intOf(this.evalExpr(member.base.index, frame), member.base.file, member.base.line);
        const parentObj = this.heap.get(parent.id, { file: member.base.file, line: member.base.line });
        const rows = parentObj.dims?.[0] ?? 0;
        const cols = parentObj.dims?.[1] ?? 0;
        if (index < 0 || index >= rows) {
          fail(member.base.file, member.base.line, `行下标 ${index} 越界（共 ${rows} 行）`, '请检查二维 vector 的行下标。');
        }
        return num(member.name === 'size' ? cols : cols === 0 ? 1 : 0, { kind: 'long', unsigned: true });
      }
    }
    const baseLv = this.resolveLValue(member.base, frame);
    const value = baseLv.get();
    if (value.k !== 'obj') {
      fail(member.file, member.line, `对象没有成员函数 ${member.name}`, '受限 vector 成员调用需要 vector 变量。');
    }
    const obj = this.heap.get(value.id, { file: member.file, line: member.line });
    const loc = { file: member.file, line: member.line };
    const rowView = obj.rowOf !== undefined;
    const outerRows = obj.rowIds !== undefined;
    const mutating = new Set(['push_back', 'pop_back', 'clear', 'resize', 'reserve', 'assign', 'insert', 'erase']);
    if (rowView && mutating.has(member.name)) {
      fail(member.file, member.line, `行视图不支持 ${member.name}() 改变长度`, '行长度变化留到 D3；D2 只支持元素读写和行遍历。');
    }
    if (value.readonly && mutating.has(member.name)) {
      fail(member.file, member.line, `const vector 不能调用 ${member.name}()`, 'const 引用只读。');
    }
    const dims = value.t.dims ?? [];
    const base = value.t.base ?? { kind: 'int' as const };
    const is2d = value.t.base?.kind === 'vector' || dims.length >= 2;
    const rowCount = outerRows
      ? (obj.rowIds?.length ?? 0)
      : rowView
        ? (obj.rowLength ?? 0)
        : dims.length >= 2
          ? (obj.dims?.[0] ?? 0)
          : (obj.elems?.length ?? 0);
    const method = member.name;
    if (outerRows) {
      if (method === 'size') return num(rowCount, { kind: 'long', unsigned: true });
      if (method === 'empty') return num(rowCount === 0 ? 1 : 0, { kind: 'bool' });
      if (method === 'capacity') {
        if (args.length !== 0) fail(member.file, member.line, 'capacity 不接受参数', '请写 a.capacity()。');
        return num(obj.cap ?? rowCount, { kind: 'long', unsigned: true });
      }
      if (method === 'reserve') {
        if (args.length !== 1) fail(member.file, member.line, 'reserve 需要 1 个容量参数', '例如 a.reserve(10)。');
        const n = intOf(this.evalExpr(args[0], frame), member.file, member.line);
        if (n < 0) fail(member.file, member.line, 'reserve 容量不能为负数', '请检查参数。');
        if (n > 10000) fail(member.file, member.line, 'reserve 容量超过 10000', '请缩小教学样例。');
        if (n > (obj.cap ?? 0)) {
          obj.cap = n;
          obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
          this.heap.touch(obj);
        }
        return VOID_VALUE;
      }
      if (method === 'push_back') {
        if (args.length !== 1) fail(member.file, member.line, '二维 push_back 需要 1 个 vector 行', '例如 dp.push_back(row)。');
        const raw = this.evalExpr(args[0], frame);
        const rowValue = this.requireVectorValue(raw, { kind: 'vector', base: obj.elemType ?? { kind: 'int' } }, member.file, member.line, '二维 push_back 行');
        const rowObj = this.heap.get(rowValue.id, loc);
        if (rowObj.kind !== 'vector' || !rowObj.elems) fail(member.file, member.line, 'push_back 需要 vector<int> 行', '请传入一维 vector。');
        if ((obj.rowIds?.length ?? 0) >= 10000) fail(member.file, member.line, '二维 vector 行数超过 10000', '请缩小教学样例。');
        this.checkMatrixElementBudget(obj, rowObj.elems.length, loc);
        this.heap.appendRow(obj, rowObj, loc);
        return VOID_VALUE;
      }
      if (method === 'clear') {
        if (args.length !== 0) fail(member.file, member.line, 'clear 不接受参数', '请写 a.clear()。');
        for (const rowId of obj.rowIds ?? []) this.heap.destroyIfAlive(rowId);
        obj.rowIds = [];
        obj.ownedIds = [];
        obj.dims = [0];
        obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
        this.heap.touch(obj);
        return VOID_VALUE;
      }
      if (method === 'resize') {
        if (args.length < 1 || args.length > 2) fail(member.file, member.line, '二维 resize 需要行数参数', '只支持调整行数，不补列。');
        const n = intOf(this.evalExpr(args[0], frame), member.file, member.line);
        if (n < 0) fail(member.file, member.line, '二维 resize 行数不能为负', '请检查参数。');
        if (n > 10000) fail(member.file, member.line, '二维 resize 行数超过 10000', '请缩小教学样例。');
        let fillElems: CValue[] = [];
        if (args[1]) {
          const rawFill = this.evalExpr(args[1], frame);
          const fill = this.requireVectorValue(rawFill, { kind: 'vector', base: obj.elemType ?? { kind: 'int' } }, member.file, member.line, '二维 resize 填充行');
          fillElems = [...(this.heap.get(fill.id, loc).elems ?? [])];
        }
        obj.rowIds ??= [];
        if (n < obj.rowIds.length) {
          for (const rowId of obj.rowIds.slice(n)) this.heap.destroyIfAlive(rowId);
          obj.rowIds = obj.rowIds.slice(0, n);
        } else if (n > obj.rowIds.length) {
          const added = n - obj.rowIds.length;
          this.checkMatrixElementBudget(obj, added * fillElems.length, loc);
          while (obj.rowIds.length < n) {
            const rowId = this.heap.addRowObject(fillElems, obj.elemType ?? { kind: 'int' }, obj.frameDepth, obj.id, obj.rowIds.length, false);
            obj.rowIds.push(rowId);
            obj.ownedIds ??= [];
            obj.ownedIds.push(rowId);
          }
        }
        obj.ownedIds = [...obj.rowIds];
        obj.rowIds.forEach((id, index) => { const row = this.heap.get(id, loc); row.rowIndex = index; });
        obj.dims = [obj.rowIds.length];
        obj.cap = Math.max(obj.cap ?? 0, obj.rowIds.length);
        obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
        this.heap.touch(obj);
        return VOID_VALUE;
      }
      if (method === 'at') fail(member.file, member.line, '二维 vector 暂不支持 at()', '请使用行列下标访问。');
      if (method === 'insert' || method === 'erase') {
        fail(member.file, member.line, `二维 vector 暂不支持 ${method} 行区间`, '当前只支持行列下标、行 push_back 和 clear。');
      }
      fail(member.file, member.line, `二维 vector 暂不支持 ${method}()`, '当前支持 size/empty/capacity/reserve/push_back/clear/resize。');
    }
    if (method === 'size') return num(rowCount, { kind: 'long', unsigned: true });
    if (method === 'empty') return num(rowCount === 0 ? 1 : 0, { kind: 'bool' });
    if (method === 'capacity') {
      if (args.length !== 0) fail(member.file, member.line, 'capacity 不接受参数', '请写 a.capacity()。');
      return num(rowView ? (obj.rowLength ?? 0) : (obj.cap ?? (obj.elems?.length ?? 0)), { kind: 'long', unsigned: true });
    }
    if (method === 'reserve') {
      if (args.length !== 1) fail(member.file, member.line, 'reserve 需要 1 个容量参数', '例如 a.reserve(10)。');
      const n = intOf(this.evalExpr(args[0], frame), member.file, member.line);
      if (n < 0) fail(member.file, member.line, 'reserve 容量不能为负数', '请检查参数。');
      if (n > 10000) fail(member.file, member.line, 'reserve 容量超过 10000', '请缩小教学样例。');
      if (n > (obj.cap ?? 0)) {
        obj.cap = n;
        obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
        this.heap.touch(obj);
      }
      return VOID_VALUE;
    }
    if (method === 'at') {
      if (is2d && !rowView) fail(member.file, member.line, '二维 vector 暂不支持 at()', '请使用行列下标访问。');
      if (args.length !== 1) fail(member.file, member.line, 'at 需要 1 个下标参数', '例如 a.at(0)。');
      const index = intOf(this.evalExpr(args[0], frame), member.file, member.line);
      const length = rowView ? (obj.rowLength ?? 0) : (obj.elems?.length ?? 0);
      if (index < 0 || index >= length) fail(member.file, member.line, `at(${index}) 越界（共 ${length} 个元素）`, '请检查下标或先检查 size()。');
      return this.readLValue(this.indexLValue(value, index, member.file, member.line));
    }
    if (method === 'front' || method === 'back') {
      if (is2d) fail(member.file, member.line, `二维 vector 暂不支持 ${method}()`, '请使用行/列下标访问。');
      if (rowCount === 0) fail(member.file, member.line, `空 vector 不能调用 ${method}()`, '请先检查 empty()。');
      const index = method === 'front' ? 0 : rowCount - 1;
      return this.readLValue(this.indexLValue(value, index, member.file, member.line));
    }
    if (method === 'begin' || method === 'end') {
      if (obj.kind !== 'vector') fail(member.file, member.line, '二维 vector 暂不支持 begin/end 行迭代', '请使用下标遍历。');
      const off = method === 'end' ? (obj.elems?.length ?? 0) * Math.max(1, sizeofType(base)) : 0;
      return makePtr(obj.id, off, base, undefined, Boolean(value.readonly), obj.shapeVersion ?? 0);
    }
    if (method === 'push_back') {
      if (is2d) fail(member.file, member.line, '二维 vector 暂不支持 push_back', '请使用预分配和下标写入。');
      if (args.length !== 1) fail(member.file, member.line, 'push_back 需要 1 个参数', '例如 a.push_back(3)。');
      if (obj.parentMatrixId !== undefined) {
        const parent = this.heap.get(obj.parentMatrixId, loc);
        this.checkMatrixElementBudget(parent, 1, loc);
      }
      const item = convertValue(this.evalExpr(args[0], frame), base, member.file, member.line);
      obj.elems ??= [];
      if (obj.elems.length >= 10000) fail(member.file, member.line, 'vector 元素数超过 10000', '请缩小教学样例。');
      obj.elems.push(item);
      obj.dims = [obj.elems.length];
      let cap = obj.cap ?? 0;
      while (cap < obj.elems.length) cap = cap === 0 ? 1 : cap * 2;
      obj.cap = cap;
      obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
      this.heap.touch(obj);
      return VOID_VALUE;
    }
    if (method === 'pop_back') {
      if (is2d || !obj.elems?.length) fail(member.file, member.line, '空 vector 不能 pop_back', '请先检查 empty()。');
      obj.elems.pop();
      obj.dims = [obj.elems.length];
      obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
      this.heap.touch(obj);
      return VOID_VALUE;
    }
    if (method === 'clear') {
      if (is2d) fail(member.file, member.line, '二维 vector 暂不支持 clear', '请重新构造。');
      obj.elems = [];
      obj.dims = [0];
      obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
      this.heap.touch(obj);
      return VOID_VALUE;
    }
    if (method === 'resize') {
      if (is2d) fail(member.file, member.line, '二维 vector 暂不支持 resize', '请重新构造。');
      if (args.length < 1 || args.length > 2) fail(member.file, member.line, 'resize 需要 1 或 2 个参数', '例如 a.resize(5, 0)。');
      const n = intOf(this.evalExpr(args[0], frame), member.file, member.line);
      if (n < 0) fail(member.file, member.line, 'resize 大小不能为负数', '请检查参数。');
      if (n > 10000) fail(member.file, member.line, 'vector 元素数超过 10000', '请缩小教学样例。');
      if (obj.parentMatrixId !== undefined) {
        const parent = this.heap.get(obj.parentMatrixId, loc);
        this.checkMatrixElementBudget(parent, Math.max(0, n - (obj.elems?.length ?? 0)), loc);
      }
      const fill = args[1] ? convertValue(this.evalExpr(args[1], frame), base, member.file, member.line) : defaultValue(base);
      obj.elems ??= [];
      if (n < obj.elems.length) obj.elems.length = n;
      while (obj.elems.length < n) obj.elems.push(fill);
      obj.dims = [n];
      obj.cap = Math.max(obj.cap ?? 0, n);
      obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
      this.heap.touch(obj);
      return VOID_VALUE;
    }
    if (method === 'insert') {
      if (is2d) fail(member.file, member.line, '二维 vector 暂不支持 insert', '当前只支持一维单元素 insert。');
      if (args.length !== 2) {
        fail(member.file, member.line, 'insert 仅支持 insert(pos, value) 单元素重载', '区间/计数/initializer_list 重载暂不支持。');
      }
      if (obj.parentMatrixId !== undefined) {
        const parent = this.heap.get(obj.parentMatrixId, loc);
        this.checkMatrixElementBudget(parent, 1, loc);
      }
      const index = this.vectorPositionIndex(this.evalExpr(args[0], frame), obj, member.file, member.line, true);
      const item = convertValue(this.evalExpr(args[1], frame), base, member.file, member.line);
      obj.elems ??= [];
      if (obj.elems.length >= 10000) fail(member.file, member.line, 'vector 元素数超过 10000', '请缩小教学样例。');
      obj.elems.splice(index, 0, item);
      obj.dims = [obj.elems.length];
      let cap = obj.cap ?? 0;
      while (cap < obj.elems.length) cap = cap === 0 ? 1 : cap * 2;
      obj.cap = cap;
      obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
      this.heap.touch(obj);
      return makePtr(obj.id, index * Math.max(1, sizeofType(base)), base, undefined, false, obj.shapeVersion);
    }
    if (method === 'erase') {
      if (is2d) fail(member.file, member.line, '二维 vector 暂不支持 erase', '当前只支持一维单元素 erase。');
      if (args.length !== 1) {
        fail(member.file, member.line, 'erase 仅支持 erase(pos) 单元素重载', '区间 erase 暂不支持。');
      }
      const index = this.vectorPositionIndex(this.evalExpr(args[0], frame), obj, member.file, member.line, false);
      obj.elems?.splice(index, 1);
      obj.dims = [obj.elems?.length ?? 0];
      obj.shapeVersion = (obj.shapeVersion ?? 0) + 1;
      this.heap.touch(obj);
      return makePtr(obj.id, index * Math.max(1, sizeofType(base)), base, undefined, false, obj.shapeVersion);
    }
    fail(member.file, member.line, `当前 vector 动画暂不支持 ${method}()`, '支持 size/empty/at/capacity/reserve/front/back/push_back/pop_back/clear/resize/insert/erase/begin/end。');
  }

  private vectorPositionIndex(
    position: CValue,
    obj: HeapObject,
    file: string,
    line: number,
    allowEnd: boolean,
  ): number {
    if (position.k !== 'ptr' || position.id === null) {
      fail(file, line, 'vector 位置不是有效指针', '请使用 a.begin()、a.end() 或元素地址。');
    }
    if (position.id !== obj.id) {
      fail(file, line, 'vector 位置属于另一个容器', '位置必须来自同一个 vector。');
    }
    if (position.shapeVersion !== undefined && (obj.shapeVersion ?? 0) !== position.shapeVersion) {
      fail(file, line, 'vector 位置已失效：容器结构已改变', 'begin/end/元素地址在 push_back/reserve/insert/erase 等结构变化后不能继续使用。');
    }
    const elemSize = Math.max(1, sizeofType(obj.elemType ?? { kind: 'int' }));
    if (position.off % elemSize !== 0) {
      fail(file, line, 'vector 位置没有对齐到元素边界', '请使用 begin()/end() 加整数偏移。');
    }
    const index = position.off / elemSize;
    const length = obj.elems?.length ?? 0;
    const upper = allowEnd ? length : length - 1;
    if (index < 0 || index > upper) {
      fail(file, line, `vector 位置越界（索引 ${index}，长度 ${length}）`, '请检查 begin/end 偏移。');
    }
    return index;
  }

  private evalNew(expr: Extract<Expr, { t: 'new' }>, frame: FrameState | null): CValue {
    const loc = { file: expr.file, line: expr.line };
    const frameDepth = frame?.depth ?? -1;
    if (expr.count) {
      const count = intOf(this.evalExpr(expr.count, frame), expr.file, expr.line);
      if (count <= 0) fail(expr.file, expr.line, 'new[] 的元素个数必须大于 0', '请检查数组大小。');
      const arrayType: CType = { kind: 'array', base: expr.type, dims: [count] };
      const value = this.heap.allocateArray(arrayType, { frameDepth, isHeap: true, origin: 'new', loc });
      if (value.k !== 'obj') fail(expr.file, expr.line, 'new[] 分配失败', '请检查数组大小。');
      this.record('alloc', expr.file, expr.line);
      return makePtr(value.id, 0, expr.type);
    }
    const value = this.heap.allocateNew(expr.type, { frameDepth, isHeap: true, loc });
    if (expr.args.length > 0) {
      if (expr.type.kind !== 'struct' && expr.type.kind !== 'array') {
        const pointer = this.asPointer(value, expr.file, expr.line);
        const first = this.evalExpr(expr.args[0], frame);
        const converted = convertValue(first, expr.type, expr.file, expr.line);
        this.storeThroughPointer(pointer, expr.type, converted, expr.file, expr.line);
      } else if (expr.args.length > 0) {
        fail(expr.file, expr.line, '暂不支持 C++ 结构体构造参数', '请使用 new T 后再给字段赋值。');
      }
    }
    this.record('alloc', expr.file, expr.line);
    return value;
  }

  private evalDelete(expr: Extract<Expr, { t: 'delete' }>, frame: FrameState | null): CValue {
    const pointer = this.asPointer(this.evalExpr(expr.operand, frame), expr.file, expr.line);
    if (pointer.id === null) return VOID_VALUE;
    const obj = this.heap.objects.get(pointer.id);
    if (!obj) fail(expr.file, expr.line, '释放了不存在的对象', '这通常是解释器内部错误。');
    if (!obj.alive) {
      fail(expr.file, expr.line, '重复释放已经 free/delete 的内存', '请检查是否对同一指针释放了两次。');
    }
    if (obj.origin !== 'new') {
      fail(expr.file, expr.line, 'delete 了非 new 分配的内存', 'delete 只能释放 new/new[] 分配的对象；malloc 请用 free。');
    }
    this.heap.destroy(pointer.id, { file: expr.file, line: expr.line });
    this.record('free', expr.file, expr.line);
    return VOID_VALUE;
  }

  // =========================================================================
  // 左值
  // =========================================================================

  private resolveLValue(expr: Expr, frame: FrameState | null): LValue {
    this.lastFile = expr.file;
    this.lastLine = expr.line;
    if (expr.t === 'ident') {
      const cell = this.lookupCell(expr.name, frame);
      if (!cell) fail(expr.file, expr.line, `未定义的变量 ${expr.name}`, '请检查变量是否已声明。');
      return this.cellLValue(cell, frame);
    }
    if (expr.t === 'index') {
      const baseValue = this.evalExpr(expr.base, frame);
      const index = intOf(this.evalExpr(expr.index, frame), expr.file, expr.line);
      return this.indexLValue(baseValue, index, expr.file, expr.line);
    }
    if (expr.t === 'member') {
      return this.memberLValue(expr, frame);
    }
    if (expr.t === 'unary' && expr.op === '*') {
      const pointer = this.asPointer(this.evalExpr(expr.expr, frame), expr.file, expr.line);
      return this.lvalueFromPointer(pointer, expr.file, expr.line);
    }
    if (expr.t === 'call' && expr.callee.t === 'member' && expr.callee.name === 'at') {
      if (expr.args.length !== 1) {
        fail(expr.file, expr.line, 'at 需要 1 个下标参数', '只支持 a.at(i) 单元素访问。');
      }
      const base = this.resolveLValue(expr.callee.base, frame).get();
      if (base.k !== 'obj' || base.t.kind !== 'vector' || (base.t.dims?.length ?? 0) >= 2) {
        fail(expr.file, expr.line, 'at() 当前只支持一维 vector', '二维 at 暂不支持，请使用行列下标。');
      }
      const obj = this.heap.get(base.id, { file: expr.file, line: expr.line });
      const index = intOf(this.evalExpr(expr.args[0], frame), expr.file, expr.line);
      const length = obj.rowOf !== undefined ? (obj.rowLength ?? 0) : (obj.elems?.length ?? 0);
      if (index < 0 || index >= length) {
        fail(expr.file, expr.line, `at(${index}) 越界（共 ${length} 个元素）`, '请检查下标或先检查 size()。');
      }
      return this.indexLValue(base, index, expr.file, expr.line);
    }
    if (expr.t === 'call' && expr.callee.t === 'member' && (expr.callee.name === 'front' || expr.callee.name === 'back')) {
      if (expr.args.length !== 0) {
        fail(expr.file, expr.line, `${expr.callee.name} 不接受参数`, '请使用 a.front() 或 a.back()。');
      }
      const base = this.resolveLValue(expr.callee.base, frame).get();
      if (base.k !== 'obj' || base.t.kind !== 'vector' || (base.t.dims?.length ?? 0) >= 2) {
        fail(expr.file, expr.line, `${expr.callee.name}() 需要一维 vector`, '二维行视图的 front/back 暂不支持。');
      }
      const obj = this.heap.get(base.id, { file: expr.file, line: expr.line });
      const length = obj.rowOf !== undefined ? (obj.rowLength ?? 0) : (obj.elems?.length ?? 0);
      if (length === 0) fail(expr.file, expr.line, `空 vector 不能调用 ${expr.callee.name}()`, '请先检查 empty()。');
      return this.indexLValue(base, expr.callee.name === 'front' ? 0 : length - 1, expr.file, expr.line);
    }
    fail(expr.file, expr.line, '该表达式不能作为左值', '只能对变量、数组元素、结构体字段或 *指针 赋值/取地址。');
  }

  private cellLValue(cell: Cell, frame: FrameState | null): LValue {
    const cellObj = cell.value.k === 'obj' ? this.heap.objects.get(cell.value.id) : undefined;
    return {
      type: cell.type,
      assignable: true,
      readonly: cell.readonly,
      rowView: cellObj?.rowOf !== undefined,
      get: () => this.readCell(cell),
      set: (value: CValue) => this.writeCell(cell, value),
      address: () => this.addressOfCell(cell, frame),
    };
  }

  private rowLValue(row: HeapObject, readonly: boolean): LValue {
    const rowType: CType = {
      kind: 'vector',
      base: row.elemType ?? { kind: 'int' },
      dims: [row.elems?.length ?? 0],
    };
    return {
      type: rowType,
      assignable: true,
      readonly,
      get: () => objValue(row.id, rowType, readonly),
      set: (value: CValue) => {
        if (readonly) fail(this.lastFile, this.lastLine, '不能修改 const 行', 'const 行只读。');
        if (value.k !== 'obj') fail(this.lastFile, this.lastLine, '行赋值需要 vector 值', '请检查赋值右侧。');
        const src = this.heap.get(value.id, { file: this.lastFile, line: this.lastLine });
        if (row.parentMatrixId !== undefined) {
          const parent = this.heap.get(row.parentMatrixId, { file: this.lastFile, line: this.lastLine });
          const extra = (src.elems?.length ?? 0) - (row.elems?.length ?? 0);
          this.checkMatrixElementBudget(parent, extra, { file: this.lastFile, line: this.lastLine });
        }
        this.heap.copyVectorInto(row, src, { file: this.lastFile, line: this.lastLine });
      },
      address: () => makePtr(row.id, 0, rowType, undefined, readonly),
    };
  }

  private indexLValue(baseValue: CValue, index: number, file: string, line: number): LValue {
    const loc = { file, line };
    if (baseValue.k === 'obj' && (baseValue.t.kind === 'array' || baseValue.t.kind === 'vector')) {
      const obj = this.heap.get(baseValue.id, loc);
      if (obj.rowIds) {
        if (index < 0 || index >= obj.rowIds.length) {
          fail(file, line, `行下标 ${index} 越界（共 ${obj.rowIds.length} 行）`, '请检查二维 vector 的行下标。');
        }
        const rowObj = this.heap.get(obj.rowIds[index], loc);
        return this.rowLValue(rowObj, Boolean(baseValue.readonly));
      }
      if (obj.rowOf !== undefined && obj.rowLength !== undefined && obj.rowIndex !== undefined) {
        if (index < 0 || index >= obj.rowLength) {
          fail(file, line, `行内下标 ${index} 越界（共 ${obj.rowLength} 列）`, '请检查二维 vector 的列下标。');
        }
        const parent = this.heap.get(obj.rowOf, loc);
        if ((parent.shapeVersion ?? 0) !== (obj.rowShapeVersion ?? 0)) {
          fail(file, line, '行视图已失效：父矩阵结构已改变', '行遍历期间不能改变矩阵结构。');
        }
        const cols = parent.dims?.[1] ?? obj.rowLength;
        const flat = obj.rowIndex * cols + index;
        return this.elementLValue(parent.id, flat, obj.elemType ?? { kind: 'int' }, loc, Boolean(baseValue.readonly));
      }
      if (obj.parentMatrixId !== undefined) {
        const len = obj.elems?.length ?? 0;
        if (index < 0 || index >= len) {
          fail(file, line, `列下标 ${index} 越界（共 ${len} 列）`, '请检查二维 vector 的列下标。');
        }
      }
      const dims = baseValue.t.dims ?? [];
      const base = baseValue.t.base ?? { kind: 'int' as const };
      if (dims.length <= 1) {
        if (base.kind === 'struct') {
          const element = this.heap.readElement(obj, index, loc);
          if (element.k !== 'obj') fail(file, line, '结构体数组元素损坏', '这通常是解释器内部错误。');
          return this.structObjectLValue(element.id, base, loc);
        }
        if (base.kind === 'array') {
          const element = this.heap.readElement(obj, index, loc);
          if (element.k !== 'obj') fail(file, line, '数组元素损坏', '这通常是解释器内部错误。');
          return {
            type: base,
            assignable: false,
            get: () => element,
            set: () => fail(file, line, '数组不能整体赋值', '请使用循环或 memcpy。'),
            address: () => makePtr(element.id, 0, base),
          };
        }
        return this.elementLValue(obj.id, index, base, loc, Boolean(baseValue.readonly));
      }
      const elementType = arrayElemType(baseValue.t) ?? base;
      const rows = obj.dims?.[0] ?? 0;
      const cols = obj.dims?.[1] ?? 0;
      if (index < 0 || index >= rows) {
        fail(file, line, `行下标 ${index} 越界（共 ${rows} 行）`, '请检查二维 vector 的行下标。');
      }
      const off = index * sizeofType(elementType);
      const decayed = arrayElemType(elementType) ?? elementType;
      const pointer = makePtr(
        obj.id,
        off,
        decayed,
        undefined,
        Boolean(baseValue.readonly),
        obj.kind === 'vector' || obj.kind === 'matrix' ? obj.shapeVersion ?? 0 : undefined,
      );
      pointer.rowCols = cols;
      return this.arrayViewLValue(pointer, elementType, loc);
    }
    let pointer: PtrValue;
    if (baseValue.k === 'ptr') pointer = baseValue;
    else if (baseValue.k === 'num' && baseValue.n === 0) {
      fail(file, line, '空指针不能下标访问', '请先让指针指向有效对象。');
    } else {
      fail(file, line, '只能对数组或指针使用下标', '请检查下标表达式左侧的类型。');
    }
    if (pointer.id === null) fail(file, line, '空指针不能下标访问', '请先让指针指向有效对象。');
    const elem = pointer.elem;
    if (pointer.rowCols !== undefined && (index < 0 || index >= pointer.rowCols)) {
      fail(file, line, `列下标 ${index} 越界（共 ${pointer.rowCols} 列）`, '请检查二维 vector 的列下标。');
    }
    if (elem.kind === 'array') {
      const off = pointer.off + index * sizeofType(elem);
      const decayed = arrayElemType(elem) ?? elem;
      return this.arrayViewLValue(makePtr(pointer.id, off, decayed, undefined, pointer.readonly), elem, loc);
    }
    if (elem.kind === 'struct') {
      const off = pointer.off + index * sizeofType(elem);
      const target = this.resolveStructObject(makePtr(pointer.id, off, elem), file, line);
      return this.structObjectLValue(target.id, elem, loc);
    }
    const off = pointer.off + index * sizeofType(elem);
    return this.pointerElementLValue(pointer.id, off, elem, file, line, Boolean(pointer.readonly), pointer.shapeVersion, pointer.rowCols);
  }

  private elementLValue(objId: ObjId, index: number, type: CType, loc: HeapLoc, readonly = false): LValue {
    const guard = (this.heap.get(objId, loc).kind === 'vector' || this.heap.get(objId, loc).kind === 'matrix')
      ? { objId, version: this.heap.get(objId, loc).shapeVersion ?? 0 }
      : undefined;
    const check = (): void => {
      if (!guard) return;
      const current = this.heap.objects.get(objId);
      if (!current || !current.alive) {
        fail(this.lastFile, this.lastLine, '元素引用已失效：所属行已释放', '行被外层 clear/整体赋值后不能继续使用旧元素引用。');
      }
      if ((current.shapeVersion ?? 0) !== guard.version) {
        fail(this.lastFile, this.lastLine, '元素引用已失效：vector 结构已改变', `引用绑定于 ${loc.file}:${loc.line}；push_back/pop_back/resize/clear/整体赋值后不能继续使用旧元素引用。`);
      }
    };
    return {
      type,
      assignable: true,
      readonly,
      get: () => {
        check();
        this.noteTouch(objId, index, 'read');
        return this.heap.readElement(this.heap.get(objId, loc), index, loc);
      },
      peek: () => this.heap.readElement(this.heap.get(objId, loc), index, loc),
      isValid: () => !guard || (this.heap.get(objId, loc).shapeVersion ?? 0) === guard.version,
      set: (value: CValue) => {
        check();
        if (readonly) fail(loc.file, loc.line, '不能修改 const vector 的元素', 'const 引用只读。');
        this.noteTouch(objId, index, 'write');
        this.heap.writeElement(this.heap.get(objId, loc), index, value, loc);
      },
      address: () => {
        check();
        return makePtr(objId, index * sizeofType(type), type, undefined, readonly, guard?.version);
      },
    };
  }

  private arrayViewLValue(pointer: PtrValue, fullType: CType, loc: HeapLoc): LValue {
    return {
      type: fullType,
      assignable: false,
      readonly: pointer.readonly,
      get: () => pointer,
      set: () => fail(loc.file, loc.line, '数组不能整体赋值', '请使用循环逐个赋值。'),
      address: () => makePtr(pointer.id as ObjId, pointer.off, fullType, undefined, pointer.readonly, pointer.shapeVersion),
    };
  }

  private structObjectLValue(objId: ObjId, type: CType, loc: HeapLoc): LValue {
    return {
      type,
      assignable: true,
      get: () => objValue(objId, type),
      set: (value: CValue) => {
        if (value.k !== 'obj') fail(loc.file, loc.line, '结构体赋值需要结构体值', '请检查赋值右侧。');
        this.heap.copyStructInto(this.heap.get(objId, loc), this.heap.get(value.id, loc), loc);
      },
      address: () => makePtr(objId, 0, type),
    };
  }

  private pointerElementLValue(
    objId: ObjId,
    off: number,
    type: CType,
    file: string,
    line: number,
    readonly = false,
    shapeVersion?: number,
    rowCols?: number,
  ): LValue {
    const loc = { file, line };
    const obj = this.heap.get(objId, loc);
    if (obj.kind === 'heapobj') {
      this.heap.ensureArray(obj, type, loc);
    }
    if (obj.scalar) {
      if (off !== 0) fail(file, line, '标量指针的偏移超出范围', '请检查指针算术。');
      return {
        type,
        assignable: true,
        get: () => this.heap.readScalar(obj, loc),
        set: (value: CValue) => this.heap.writeScalar(obj, value, loc),
        address: () => makePtr(objId, 0, type),
      };
    }
    const elemSize = Math.max(1, sizeofType(obj.elemType ?? type));
    if (off % elemSize !== 0) {
      fail(file, line, '指针偏移没有对齐到元素边界', '请检查指针强制转换或指针算术。');
    }
    const index = off / elemSize;
    const elemType = obj.elemType ?? type;
    const guard = (obj.kind === 'vector' || obj.kind === 'matrix')
      ? { version: shapeVersion ?? obj.shapeVersion ?? 0 }
      : undefined;
    const check = (): void => {
      if (!guard) return;
      const current = this.heap.get(objId, loc);
      if ((current.shapeVersion ?? 0) !== guard.version) {
        fail(this.lastFile, this.lastLine, '元素引用已失效：vector 结构已改变', `引用绑定于 ${file}:${line}；push_back/pop_back/resize/clear/整体赋值后不能继续使用旧元素引用。`);
      }
    };
    return {
      type,
      assignable: true,
      readonly,
      get: () => {
        check();
        this.noteTouch(objId, index, 'read');
        const value = this.heap.readElement(obj, index, loc);
        return convertValue(value, type, file, line);
      },
      peek: () => convertValue(this.heap.readElement(obj, index, loc), type, file, line),
      isValid: () => !guard || (this.heap.get(objId, loc).shapeVersion ?? 0) === guard.version,
      set: (value: CValue) => {
        check();
        if (readonly) fail(file, line, '不能修改 const vector 的元素', 'const 引用只读。');
        this.noteTouch(objId, index, 'write');
        this.heap.writeElement(obj, index, convertValue(value, elemType, file, line), loc);
      },
      address: () => {
        check();
        return makePtr(objId, off, type, undefined, readonly, guard?.version);
      },
    };
  }

  private lvalueFromPointer(pointer: PtrValue, file: string, line: number): LValue {
    if (pointer.id === null) fail(file, line, '空指针解引用', '请先让指针指向有效对象。');
    const loc = { file, line };
    const obj = this.heap.get(pointer.id, loc);
    if (pointer.field) {
      const fieldType = this.fieldType(obj, pointer.field, file, line);
      return this.memberFieldLValue(obj, pointer.field, fieldType, file, line);
    }
    if (pointer.elem.kind === 'array') {
      return this.arrayViewLValue(pointer, pointer.elem, loc);
    }
    if (pointer.elem.kind === 'struct') {
      const target = this.resolveStructObject(pointer, file, line);
      return this.structObjectLValue(target.id, pointer.elem, loc);
    }
    return this.pointerElementLValue(pointer.id, pointer.off, pointer.elem, file, line, Boolean(pointer.readonly), pointer.shapeVersion, pointer.rowCols);
  }

  private resolveStructObject(pointer: PtrValue, file: string, line: number): HeapObject {
    const loc = { file, line };
    if (pointer.id === null) fail(file, line, '空指针访问结构体', '请先分配或指向有效结点。');
    const root = this.heap.get(pointer.id, loc);
    if (pointer.field) {
      const value = this.heap.readField(root, pointer.field, loc);
      if (value.k !== 'obj') fail(file, line, '该字段不是结构体', '请检查成员类型。');
      return this.heap.get(value.id, loc);
    }
    if (root.kind === 'heapobj') {
      const elemSize = Math.max(1, sizeofType(pointer.elem));
      const bytes = root.byteSize ?? 0;
      if (bytes > elemSize) this.heap.ensureArray(root, pointer.elem, loc);
      else this.heap.ensureStruct(root, pointer.elem, loc);
    }
    if (root.fields) {
      if (pointer.off !== 0) {
        fail(file, line, '暂不支持对结构体内部的字节偏移访问', '请通过结构体字段访问。');
      }
      return root;
    }
    if (root.elems) {
      const index = pointer.off / Math.max(1, sizeofType(pointer.elem));
      const value = this.heap.readElement(root, index, loc);
      if (value.k !== 'obj') fail(file, line, '该数组元素不是结构体', '请检查数组类型。');
      return this.heap.get(value.id, loc);
    }
    fail(file, line, '该指针不指向结构体', '请检查指针类型。');
  }

  private memberLValue(expr: Extract<Expr, { t: 'member' }>, frame: FrameState | null): LValue {
    let obj: HeapObject;
    if (expr.arrow) {
      const pointer = this.asPointer(this.evalExpr(expr.base, frame), expr.file, expr.line);
      obj = this.resolveStructObject(pointer, expr.file, expr.line);
    } else {
      const base = this.evalExpr(expr.base, frame);
      if (base.k !== 'obj') {
        fail(expr.file, expr.line, '只有结构体可以使用 . 访问字段', '请检查左侧是否为结构体变量。');
      }
      obj = this.heap.get(base.id, { file: expr.file, line: expr.line });
    }
    const fieldType = this.fieldType(obj, expr.name, expr.file, expr.line);
    return this.memberFieldLValue(obj, expr.name, fieldType, expr.file, expr.line);
  }

  private fieldType(obj: HeapObject, name: string, file: string, line: number): CType {
    const def = obj.structDef;
    if (!def) fail(file, line, '该对象不是结构体', '请检查 . 或 -> 的左侧。');
    const field = def.fields.find((item) => item.name === name);
    if (!field) {
      fail(file, line, `结构体 ${def.name} 没有字段 ${name}`, `可用字段：${def.fields.map((item) => item.name).join(', ') || '无'}。`);
    }
    return field.type;
  }

  private memberFieldLValue(obj: HeapObject, name: string, fieldType: CType, file: string, line: number): LValue {
    const loc = { file, line };
    return {
      type: fieldType,
      assignable: true,
      get: () => this.heap.readField(obj, name, loc),
      set: (value: CValue) => {
        if (fieldType.kind === 'struct') {
          const target = this.heap.readField(obj, name, loc);
          if (target.k !== 'obj' || value.k !== 'obj') fail(file, line, '结构体字段赋值类型不符', '请检查赋值两侧。');
          this.heap.copyStructInto(this.heap.get(target.id, loc), this.heap.get(value.id, loc), loc);
          return;
        }
        if (fieldType.kind === 'array') fail(file, line, '数组字段不能整体赋值', '请逐元素赋值。');
        this.heap.writeField(obj, name, this.castTo(value, fieldType, file, line), loc);
      },
      address: () => {
        const value = this.heap.readField(obj, name, loc);
        if (value.k === 'obj') return makePtr(value.id, 0, fieldType);
        return makePtr(obj.id, 0, fieldType, name);
      },
    };
  }

  // =========================================================================
  // 指针 / 结构体辅助
  // =========================================================================

  private decayValue(value: CValue): CValue {
    if (value.k === 'obj' && value.t.kind === 'array') {
      const dims = value.t.dims ?? [];
      const base = value.t.base ?? { kind: 'int' as const };
      const elem = dims.length > 1 ? arrayOf(base, dims.slice(1)) : base;
      return makePtr(value.id, 0, elem);
    }
    return value;
  }

  private asPointer(value: CValue, file: string, line: number): PtrValue {
    const decayed = this.decayValue(value);
    if (decayed.k === 'ptr') return decayed;
    if (decayed.k === 'num' && decayed.n === 0) return nullPtr();
    fail(file, line, '这里需要指针', '请检查参数或赋值是否为指针类型。');
  }

  private castTo(value: CValue, target: CType, file: string, line: number): CValue {
    if (target.kind === 'void') return VOID_VALUE;
    if (target.kind === 'ptr') {
      if (value.k === 'ptr') {
        if (value.id === null) return nullPtr(target.base ?? { kind: 'void' });
        return makePtr(value.id, value.off, target.base ?? { kind: 'void' }, value.field);
      }
      if (value.k === 'obj') return makePtr(value.id, 0, target.base ?? { kind: 'void' });
      if (value.k === 'num') {
        if (value.n === 0) return nullPtr(target.base ?? { kind: 'void' });
        fail(file, line, '非零整数不能强制转换为指针', '本引擎用符号化指针，不能把真实地址转成指针。');
      }
      fail(file, line, `不能把${typeName(valueTypeOf(value))}转换为指针`, '请检查强制转换。');
    }
    if (target.kind === 'struct') {
      if (value.k !== 'obj') fail(file, line, '强制转换为结构体需要结构体值', '请检查转换表达式。');
      return value;
    }
    if (target.kind === 'array') {
      fail(file, line, '不能强制转换为数组类型', '请使用指针类型。');
    }
    if (target.kind === 'bool') {
      return num(boolOf(value, file, line) ? 1 : 0, { kind: 'bool' });
    }
    if (target.kind === 'enum') return num(intOf(value, file, line), { ...target });
    if (isFloatType(target)) {
      if (value.k !== 'num') fail(file, line, '浮点转换需要数值', '请检查表达式。');
      return num(value.n, target);
    }
    if (isIntegerType(target)) {
      if (value.k === 'ptr') {
        if (value.id === null) return num(0, target);
        fail(file, line, '指针不能转换为整数', '如需打印地址请使用 printf("%p", p)。');
      }
      if (value.k === 'obj') fail(file, line, '数组/结构体不能转换为整数', '请检查表达式。');
      return num(intOf(value, file, line), target);
    }
    fail(file, line, `不支持强制转换为 ${typeName(target)}`, '请检查转换目标类型。');
  }

  private storeThroughPointer(pointer: PtrValue, type: CType, value: CValue, file: string, line: number): void {
    if (pointer.id === null) fail(file, line, '空指针赋值', '请先让指针指向有效对象。');
    const loc = { file, line };
    const obj = this.heap.get(pointer.id, loc);
    if (pointer.field) {
      this.heap.writeField(obj, pointer.field, this.castTo(value, type, file, line), loc);
      return;
    }
    if (obj.kind === 'heapobj') {
      const elem = pointer.elem.kind === 'void' ? type : pointer.elem;
      this.heap.ensureArray(obj, elem, loc);
    }
    if (obj.scalar) {
      if (pointer.off !== 0) fail(file, line, '标量指针的偏移超出范围', '请检查指针算术。');
      this.heap.writeScalar(obj, this.castTo(value, type, file, line), loc);
      return;
    }
    const elem = obj.elemType ?? (pointer.elem.kind === 'void' ? type : pointer.elem);
    const elemSize = Math.max(1, sizeofType(elem));
    if (pointer.off % elemSize !== 0) fail(file, line, '指针偏移没有对齐到元素边界', '请检查指针算术。');
    const index = pointer.off / elemSize;
    this.heap.writeElement(obj, index, this.castTo(value, type, file, line), loc);
  }

  private readStringValue(value: CValue, file: string, line: number): string {
    const pointer = this.asPointer(value, file, line);
    return this.heap.readCString(pointer, { file, line });
  }

  private writeStringThroughPointer(pointer: PtrValue, text: string, file: string, line: number): void {
    // stdin / JS 文本按 UTF-8 写入字节数组
    this.writeBytesThroughPointer(pointer, utf8Encode(text), file, line, true);
  }

  private writeBytesThroughPointer(
    pointer: PtrValue,
    bytes: number[],
    file: string,
    line: number,
    terminate: boolean,
  ): void {
    if (pointer.id === null) fail(file, line, '空指针不能写入字符串', '请先分配缓冲区。');
    const loc = { file, line };
    const obj = this.heap.get(pointer.id, loc);
    if (obj.kind === 'heapobj') this.heap.ensureArray(obj, { kind: 'char' }, loc);
    if (!obj.scalar && !obj.elems) fail(file, line, '目标不是可写字符缓冲区', '请使用字符数组或 malloc。');
    for (let i = 0; i < bytes.length; i += 1) {
      this.heap.writeCharAt(obj, pointer.off + i, bytes[i] & 0xff, loc);
    }
    if (terminate) this.heap.writeCharAt(obj, pointer.off + bytes.length, 0, loc);
  }

  // =========================================================================
  // 内建函数
  // =========================================================================

  private callBuiltin(name: string, args: CValue[], file: string, line: number): CValue {
    const loc = { file, line };
    if (name === 'sort') return this.sortVectorRange(args, file, line);
    switch (name) {
      case '__codeverse_cout': {
        let text = '';
        for (const value of args) {
          if (value.k === 'num') {
            if (isFloatType(value.t)) text += String(value.n);
            else if (value.t.kind === 'char') text += String.fromCharCode(value.n & 0xff);
            else text += formatIntegerValue(value.n);
          } else if (value.k === 'ptr') {
            if (value.id === null) text += '0';
            else if (value.elem.kind === 'char') text += this.readStringValue(value, file, line);
            else {
              const obj = this.heap.get(value.id, loc);
              text += value.off === 0 ? obj.addr : `${obj.addr}+${value.off}`;
            }
          } else if (value.k === 'obj' && value.t.kind === 'array' && arrayElemType(value.t)?.kind === 'char') {
            text += this.readStringValue(value, file, line);
          } else if (value.k === 'obj') {
            text += '<object>';
          } else {
            text += '<object>';
          }
        }
        this.emit(text);
        this.record('io', file, line);
        return VOID_VALUE;
      }
      case '__codeverse_cout_precision': {
        this.requireArgs(name, args, 1, file, line);
        const precision = Math.max(0, intOf(args[0], file, line));
        let text = '';
        for (const value of args.slice(1)) {
          if (value.k === 'num' && isFloatType(value.t)) text += value.n.toFixed(precision);
          else if (value.k === 'num' && value.t.kind === 'char') text += String.fromCharCode(value.n & 0xff);
          else if (value.k === 'num') text += formatIntegerValue(value.n);
          else if (value.k === 'ptr') {
            if (value.id === null) text += '0';
            else if (value.elem.kind === 'char') text += this.readStringValue(value, file, line);
            else {
              const obj = this.heap.get(value.id, loc);
              text += value.off === 0 ? obj.addr : `${obj.addr}+${value.off}`;
            }
          } else if (value.k === 'obj' && value.t.kind === 'array' && arrayElemType(value.t)?.kind === 'char') {
            text += this.readStringValue(value, file, line);
          } else {
            text += '<object>';
          }
        }
        this.emit(text);
        this.record('io', file, line);
        return VOID_VALUE;
      }
      case '__codeverse_cin': {
        const targets = args.map((value) => this.asPointer(value, file, line));
        for (const target of targets) {
          const token = this.nextCppToken();
          if (token === null) fail(file, line, 'cin 没有更多输入', '请在「输入数据」面板中补足输入。');
          if (target.id === null) fail(file, line, 'cin 目标为空指针', '请先让指针指向有效变量。');
          const obj = this.heap.get(target.id, loc);
          const type = target.elem;
          if (type.kind === 'char' && obj.elems && obj.elems.length > 1 && target.off === 0) {
            this.writeStringThroughPointer(target, token, file, line);
            continue;
          }
          if (type.kind === 'char') {
            this.storeThroughPointer(target, type, num(utf8Encode(token)[0] ?? 0, type), file, line);
          } else if (isFloatType(type)) {
            this.storeThroughPointer(target, type, num(Number.parseFloat(token), type), file, line);
          } else if (type.kind === 'bool') {
            this.storeThroughPointer(target, type, num(token === 'true' || token === '1' ? 1 : 0, type), file, line);
          } else if (type.kind === 'int' || type.kind === 'long' || type.kind === 'llong' || type.kind === 'short') {
            const parsed = parseExactIntegerText(token, 10, file, line);
            this.storeThroughPointer(target, type, num(parsed, type), file, line);
          } else {
            fail(file, line, `cin 暂不支持读取 ${typeName(type)} 类型`, '当前支持整数、浮点、char 与字符数组。');
          }
        }
        return VOID_VALUE;
      }
      case 'printf': {
        this.requireArgs(name, args, 1, file, line);
        const format = this.readStringValue(args[0], file, line);
        const text = formatPrintf(
          format,
          args.slice(1),
          {
            asInt: (value) => intOf(value, file, line),
            asFloat: (value) => numOf(value, file, line),
            asString: (value) => this.readStringValue(value, file, line),
            asPointer: (value) => {
              const pointer = this.asPointer(value, file, line);
              if (pointer.id === null) return 'nullptr';
              const obj = this.heap.get(pointer.id, loc);
              return pointer.off === 0 ? obj.addr : `${obj.addr}+${pointer.off}`;
            },
          },
          file,
          line,
        );
        this.emit(text);
        this.record('io', file, line);
        return num(utf8ByteLength(text), { kind: 'int' });
      }
      case 'puts': {
        this.requireArgs(name, args, 1, file, line);
        const text = this.readStringValue(args[0], file, line);
        this.emit(`${text}\n`);
        this.record('io', file, line);
        return num(utf8ByteLength(text) + 1, { kind: 'int' });
      }
      case 'putchar': {
        this.requireArgs(name, args, 1, file, line);
        const code = intOf(args[0], file, line) & 0xff;
        this.emit(String.fromCharCode(code));
        this.record('io', file, line);
        return num(code, { kind: 'int' });
      }
      case 'scanf': {
        this.requireArgs(name, args, 1, file, line);
        const format = this.readStringValue(args[0], file, line);
        const targets = args.slice(1).map((value) => this.asPointer(value, file, line));
        let cursor = 0;
        const result = scanInput(format, this.stdinText, this.stdinPos, (spec, text) => {
          if (cursor >= targets.length) {
            fail(file, line, 'scanf 的参数数量不足', '请检查格式串与变量地址是否一一对应。');
          }
          const target = targets[cursor];
          cursor += 1;
          this.writeScanValue(target, spec, text, file, line);
        });
        this.stdinPos = result.next;
        return num(result.count, { kind: 'int' });
      }
      case 'strlen': {
        this.requireArgs(name, args, 1, file, line);
        const pointer = this.asPointer(args[0], file, line);
        const bytes = this.heap.readCStringBytes(pointer, loc);
        return num(bytes.length, { kind: 'int' });
      }
      case 'strcmp': {
        this.requireArgs(name, args, 2, file, line);
        const a = this.heap.readCStringBytes(this.asPointer(args[0], file, line), loc);
        const b = this.heap.readCStringBytes(this.asPointer(args[1], file, line), loc);
        const length = Math.min(a.length, b.length);
        for (let i = 0; i < length; i += 1) {
          if (a[i] !== b[i]) return num(a[i] < b[i] ? -1 : 1, { kind: 'int' });
        }
        if (a.length === b.length) return num(0, { kind: 'int' });
        return num(a.length < b.length ? -1 : 1, { kind: 'int' });
      }
      case 'strcpy': {
        this.requireArgs(name, args, 2, file, line);
        const dest = this.asPointer(args[0], file, line);
        const bytes = this.heap.readCStringBytes(this.asPointer(args[1], file, line), loc);
        this.writeBytesThroughPointer(dest, bytes, file, line, true);
        return dest;
      }
      case 'strncpy': {
        this.requireArgs(name, args, 3, file, line);
        const dest = this.asPointer(args[0], file, line);
        const bytes = this.heap.readCStringBytes(this.asPointer(args[1], file, line), loc);
        const n = intOf(args[2], file, line);
        if (dest.id === null) fail(file, line, '空指针不能写入字符串', '请先分配缓冲区。');
        const obj = this.heap.get(dest.id, loc);
        if (obj.kind === 'heapobj') this.heap.ensureArray(obj, { kind: 'char' }, loc);
        for (let i = 0; i < n; i += 1) {
          const code = i < bytes.length ? bytes[i] : 0;
          this.heap.writeCharAt(obj, dest.off + i, code, loc);
        }
        return dest;
      }
      case 'memset': {
        this.requireArgs(name, args, 3, file, line);
        const dest = this.asPointer(args[0], file, line);
        const byte = intOf(args[1], file, line);
        const count = intOf(args[2], file, line);
        this.heap.memsetBytes(dest, byte, count, loc);
        return dest;
      }
      case 'srand': {
        this.requireArgs(name, args, 1, file, line);
        this.rng.srand(intOf(args[0], file, line));
        return VOID_VALUE;
      }
      case 'rand': {
        this.requireArgs(name, args, 0, file, line);
        return num(this.rng.rand(), { kind: 'int' });
      }
      case 'abs': {
        this.requireArgs(name, args, 1, file, line);
        if (args[0].k === 'num') return num(Math.abs(args[0].n), args[0].t);
        return num(Math.abs(intOf(args[0], file, line)), { kind: 'int' });
      }
      case 'sqrt': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.sqrt(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'log': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.log(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'log10': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.log10(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'pow': {
        this.requireArgs(name, args, 2, file, line);
        return num(Math.pow(numOf(args[0], file, line), numOf(args[1], file, line)), { kind: 'double' });
      }
      case 'fabs': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.abs(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'floor': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.floor(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'ceil': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.ceil(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'round': {
        this.requireArgs(name, args, 1, file, line);
        return num(Math.round(numOf(args[0], file, line)), { kind: 'double' });
      }
      case 'min': {
        this.requireArgs(name, args, 2, file, line);
        return num(Math.min(intOf(args[0], file, line), intOf(args[1], file, line)), { kind: 'int' });
      }
      case 'max': {
        this.requireArgs(name, args, 2, file, line);
        return num(Math.max(intOf(args[0], file, line), intOf(args[1], file, line)), { kind: 'int' });
      }
      case '__cv_substr': {
        this.requireArgs(name, args, 2, file, line);
        const text = this.readStringValue(args[0], file, line);
        const start = Math.max(0, intOf(args[1], file, line));
        const length = args.length >= 3 ? intOf(args[2], file, line) : text.length - start;
        return this.heap.createStringLiteral(text.substr(start, Math.max(0, length)));
      }
      case '__cv_concat': {
        this.requireArgs(name, args, 2, file, line);
        const left = this.readStringValue(args[0], file, line);
        const right = this.readStringValue(args[1], file, line);
        return this.heap.createStringLiteral(left + right);
      }
      case '__cv_strdup': {
        this.requireArgs(name, args, 1, file, line);
        return this.heap.createStringLiteral(this.readStringValue(args[0], file, line));
      }
      case '__cv_assign_str_slot': {
        this.requireArgs(name, args, 2, file, line);
        const text = this.readStringValue(args[1], file, line);
        if (utf8ByteLength(text) + 1 > 64) {
          fail(file, line, '字符串超出动画槽容量（最多 63 字节）', '请改用真实编译器运行，或缩短字符串。');
        }
        this.writeStringThroughPointer(this.asPointer(args[0], file, line), text, file, line);
        return VOID_VALUE;
      }
      case '__cv_sort_concat_str': {
        this.requireArgs(name, args, 2, file, line);
        const ptr = this.asPointer(args[0], file, line);
        const count = Math.max(0, intOf(args[1], file, line));
        if (ptr.id === null) return VOID_VALUE;
        const obj = this.heap.get(ptr.id, loc);
        const values: CValue[] = [];
        for (let i = 0; i < count; i += 1) values.push(this.heap.readElement(obj, ptr.off + i, loc));
        const textOf = (value: CValue) => this.heap.readCString(this.asPointer(value, file, line), loc);
        values.sort((a, b) => {
          const left = textOf(a);
          const right = textOf(b);
          return (right + left).localeCompare(left + right);
        });
        for (let i = 0; i < count; i += 1) this.heap.writeElement(obj, ptr.off + i, values[i], loc);
        return VOID_VALUE;
      }
      case '__cv_read_str': {
        this.requireArgs(name, args, 1, file, line);
        const token = this.nextCppToken();
        if (token === null) fail(file, line, 'cin 没有更多输入', '请补足输入。');
        if (utf8ByteLength(token) + 1 > 64) {
          fail(file, line, '字符串超出动画槽容量（最多 63 字节）', '请改用真实编译器运行，或缩短字符串。');
        }
        this.writeStringThroughPointer(this.asPointer(args[0], file, line), token, file, line);
        return VOID_VALUE;
      }
      case '__cv_concat_gt': {
        this.requireArgs(name, args, 2, file, line);
        const left = this.readStringValue(args[0], file, line);
        const right = this.readStringValue(args[1], file, line);
        return num((left + right) < (right + left) ? 1 : 0, { kind: 'bool' });
      }
      case '__cv_pq_push': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const array = this.heap.get(arrayPtr.id, loc);
        const sizeObj = this.heap.get(sizePtr.id, loc);
        let size = this.readIntPointer(sizePtr, file, line);
        const minHeap = args.length > 3 && intOf(args[3], file, line) !== 0;
        this.heap.writeElement(array, arrayPtr.off + size, args[2], loc);
        size += 1;
        let index = size - 1;
        while (index > 0) {
          const parent = Math.floor((index - 1) / 2);
          const a = this.heap.readElement(array, arrayPtr.off + index, loc);
          const b = this.heap.readElement(array, arrayPtr.off + parent, loc);
          const ordered = minHeap ? numOf(a, file, line) >= numOf(b, file, line) : numOf(a, file, line) <= numOf(b, file, line);
          if (ordered) break;
          this.heap.writeElement(array, arrayPtr.off + index, b, loc);
          this.heap.writeElement(array, arrayPtr.off + parent, a, loc);
          index = parent;
        }
        this.writeIntPointer(sizePtr, size, file, line);
        return VOID_VALUE;
      }
      case '__cv_pq_pop': {
        this.requireArgs(name, args, 2, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const array = this.heap.get(arrayPtr.id, loc);
        const sizeObj = this.heap.get(sizePtr.id, loc);
        let size = this.readIntPointer(sizePtr, file, line);
        const minHeap = args.length > 2 && intOf(args[2], file, line) !== 0;
        if (size <= 0) return VOID_VALUE;
        size -= 1;
        const last = this.heap.readElement(array, arrayPtr.off + size, loc);
        if (size > 0) {
          this.heap.writeElement(array, arrayPtr.off, last, loc);
          let index = 0;
          while (true) {
            const left = index * 2 + 1;
            const right = left + 1;
            if (left >= size) break;
            let larger = left;
            if (right < size) {
              const lv = this.heap.readElement(array, arrayPtr.off + left, loc);
              const rv = this.heap.readElement(array, arrayPtr.off + right, loc);
              const leftWins = minHeap ? numOf(lv, file, line) < numOf(rv, file, line) : numOf(lv, file, line) > numOf(rv, file, line);
              if (!leftWins) larger = right;
            }
            const current = this.heap.readElement(array, arrayPtr.off + index, loc);
            const child = this.heap.readElement(array, arrayPtr.off + larger, loc);
            const ordered = minHeap ? numOf(current, file, line) <= numOf(child, file, line) : numOf(current, file, line) >= numOf(child, file, line);
            if (ordered) break;
            this.heap.writeElement(array, arrayPtr.off + index, child, loc);
            this.heap.writeElement(array, arrayPtr.off + larger, current, loc);
            index = larger;
          }
        }
        this.writeIntPointer(sizePtr, size, file, line);
        return VOID_VALUE;
      }
      case '__cv_set_insert':
      case '__cv_set_erase': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const array = this.heap.get(arrayPtr.id, loc);
        const sizeObj = this.heap.get(sizePtr.id, loc);
        let size = this.readIntPointer(sizePtr, file, line);
        const target = numOf(args[2], file, line);
        let position = 0;
        while (position < size && numOf(this.heap.readElement(array, arrayPtr.off + position, loc), file, line) < target) position += 1;
        const found = position < size && numOf(this.heap.readElement(array, arrayPtr.off + position, loc), file, line) === target;
        if (name === '__cv_set_insert') {
          if (!found) {
            for (let i = size; i > position; i -= 1) {
              const value = this.heap.readElement(array, arrayPtr.off + i - 1, loc);
              this.heap.writeElement(array, arrayPtr.off + i, value, loc);
            }
            this.heap.writeElement(array, arrayPtr.off + position, args[2], loc);
            size += 1;
          }
        } else if (found) {
          for (let i = position; i + 1 < size; i += 1) {
            const value = this.heap.readElement(array, arrayPtr.off + i + 1, loc);
            this.heap.writeElement(array, arrayPtr.off + i, value, loc);
          }
          size -= 1;
        }
        this.writeIntPointer(sizePtr, size, file, line);
        return VOID_VALUE;
      }
      case '__cv_set_count': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        if (arrayPtr.id === null) return num(0, { kind: 'int' });
        const array = this.heap.get(arrayPtr.id, loc);
        const size = intOf(args[1], file, line);
        const target = numOf(args[2], file, line);
        for (let i = 0; i < size; i += 1) {
          if (numOf(this.heap.readElement(array, arrayPtr.off + i, loc), file, line) === target) return num(1, { kind: 'int' });
        }
        return num(0, { kind: 'int' });
      }
      case '__cv_map_index_int': {
        this.requireArgs(name, args, 4, file, line);
        const keyPtr = this.asPointer(args[0], file, line);
        const valuePtr = this.asPointer(args[1], file, line);
        const sizePtr = this.asPointer(args[2], file, line);
        if (keyPtr.id === null || valuePtr.id === null || sizePtr.id === null) return num(0, { kind: 'int' });
        const keys = this.heap.get(keyPtr.id, loc);
        const values = this.heap.get(valuePtr.id, loc);
        let size = this.readIntPointer(sizePtr, file, line);
        const target = intOf(args[3], file, line);
        for (let i = 0; i < size; i += 1) {
          if (intOf(this.heap.readElement(keys, keyPtr.off + i, loc), file, line) === target) return num(i, { kind: 'int' });
        }
        this.heap.writeElement(keys, keyPtr.off + size, num(target, { kind: 'int' }), loc);
        this.heap.writeElement(values, valuePtr.off + size, num(0, { kind: 'int' }), loc);
        size += 1;
        this.writeIntPointer(sizePtr, size, file, line);
        return num(size - 1, { kind: 'int' });
      }
      case '__cv_map_index_str': {
        this.requireArgs(name, args, 4, file, line);
        const keyPtr = this.asPointer(args[0], file, line);
        const valuePtr = this.asPointer(args[1], file, line);
        const sizePtr = this.asPointer(args[2], file, line);
        if (keyPtr.id === null || valuePtr.id === null || sizePtr.id === null) return num(0, { kind: 'int' });
        let size = this.readIntPointer(sizePtr, file, line);
        const target = this.readStringValue(args[3], file, line);
        for (let i = 0; i < size; i += 1) {
          if (this.readStringElement(keyPtr, i, file, line) === target) return num(i, { kind: 'int' });
        }
        this.writeStringElement(keyPtr, size, target, file, line);
        const values = this.heap.get(valuePtr.id, loc);
        this.heap.writeElement(values, valuePtr.off + size, num(0, { kind: 'int' }), loc);
        size += 1;
        this.writeIntPointer(sizePtr, size, file, line);
        return num(size - 1, { kind: 'int' });
      }
      case '__cv_map_count_int':
      case '__cv_map_count_str': {
        this.requireArgs(name, args, 3, file, line);
        const keyPtr = this.asPointer(args[0], file, line);
        if (keyPtr.id === null) return num(0, { kind: 'int' });
        const size = intOf(args[1], file, line);
        if (name.endsWith('_str')) {
          const target = this.readStringValue(args[2], file, line);
          for (let i = 0; i < size; i += 1) if (this.readStringElement(keyPtr, i, file, line) === target) return num(1, { kind: 'int' });
        } else {
          const target = intOf(args[2], file, line);
          const keys = this.heap.get(keyPtr.id, loc);
          for (let i = 0; i < size; i += 1) if (intOf(this.heap.readElement(keys, keyPtr.off + i, loc), file, line) === target) return num(1, { kind: 'int' });
        }
        return num(0, { kind: 'int' });
      }
      case '__cv_map_erase_int':
      case '__cv_map_erase_str': {
        this.requireArgs(name, args, 4, file, line);
        const keyPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        const valuePtr = this.asPointer(args[3], file, line);
        if (keyPtr.id === null || sizePtr.id === null || valuePtr.id === null) return VOID_VALUE;
        let size = this.readIntPointer(sizePtr, file, line);
        const isStr = name.endsWith('_str');
        const target = isStr ? this.readStringValue(args[2], file, line) : intOf(args[2], file, line);
        const keys = this.heap.get(keyPtr.id, loc);
        const values = this.heap.get(valuePtr.id, loc);
        let found = -1;
        for (let i = 0; i < size; i += 1) {
          const match = isStr
            ? this.readStringElement(keyPtr, i, file, line) === target
            : intOf(this.heap.readElement(keys, keyPtr.off + i, loc), file, line) === target;
          if (match) { found = i; break; }
        }
        if (found >= 0) {
          for (let i = found; i + 1 < size; i += 1) {
            if (isStr) this.writeStringElement(keyPtr, i, this.readStringElement(keyPtr, i + 1, file, line), file, line);
            else this.heap.writeElement(keys, keyPtr.off + i, this.heap.readElement(keys, keyPtr.off + i + 1, loc), loc);
            this.heap.writeElement(values, valuePtr.off + i, this.heap.readElement(values, valuePtr.off + i + 1, loc), loc);
          }
          size -= 1;
          this.writeIntPointer(sizePtr, size, file, line);
        }
        return VOID_VALUE;
      }
      case '__cv_set_insert_str':
      case '__cv_set_erase_str': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        let size = this.readIntPointer(sizePtr, file, line);
        const target = this.readStringValue(args[2], file, line);
        let position = 0;
        while (position < size && this.readStringElement(arrayPtr, position, file, line) < target) position += 1;
        const found = position < size && this.readStringElement(arrayPtr, position, file, line) === target;
        if (name === '__cv_set_insert_str') {
          if (!found) {
            for (let i = size; i > position; i -= 1) this.writeStringElement(arrayPtr, i, this.readStringElement(arrayPtr, i - 1, file, line), file, line);
            this.writeStringElement(arrayPtr, position, target, file, line);
            size += 1;
          }
        } else if (found) {
          for (let i = position; i + 1 < size; i += 1) this.writeStringElement(arrayPtr, i, this.readStringElement(arrayPtr, i + 1, file, line), file, line);
          size -= 1;
        }
        this.writeIntPointer(sizePtr, size, file, line);
        return VOID_VALUE;
      }
      case '__cv_set_count_str': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        if (arrayPtr.id === null) return num(0, { kind: 'int' });
        const size = intOf(args[1], file, line);
        const target = this.readStringValue(args[2], file, line);
        for (let i = 0; i < size; i += 1) if (this.readStringElement(arrayPtr, i, file, line) === target) return num(1, { kind: 'int' });
        return num(0, { kind: 'int' });
      }
      case '__cv_list_push_front': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const array = this.heap.get(arrayPtr.id, loc);
        let size = this.readIntPointer(sizePtr, file, line);
        for (let i = size; i > 0; i -= 1) this.heap.writeElement(array, arrayPtr.off + i, this.heap.readElement(array, arrayPtr.off + i - 1, loc), loc);
        this.heap.writeElement(array, arrayPtr.off, args[2], loc);
        this.writeIntPointer(sizePtr, size + 1, file, line);
        return VOID_VALUE;
      }
      case '__cv_list_pop_front': {
        this.requireArgs(name, args, 2, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const array = this.heap.get(arrayPtr.id, loc);
        let size = this.readIntPointer(sizePtr, file, line);
        for (let i = 0; i + 1 < size; i += 1) this.heap.writeElement(array, arrayPtr.off + i, this.heap.readElement(array, arrayPtr.off + i + 1, loc), loc);
        this.writeIntPointer(sizePtr, Math.max(0, size - 1), file, line);
        return VOID_VALUE;
      }
      case '__cv_resize_int':
      case '__cv_resize_ll':
      case '__cv_resize_double': {        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const array = this.heap.get(arrayPtr.id, loc);
        const oldSize = this.readIntPointer(sizePtr, file, line);
        const nextSize = Math.max(0, intOf(args[2], file, line));
        for (let i = oldSize; i < nextSize; i += 1) {
          this.heap.writeElement(array, arrayPtr.off + i, num(0, { kind: name === '__cv_resize_double' ? 'double' : name === '__cv_resize_ll' ? 'llong' : 'int' }), loc);
        }
        this.writeIntPointer(sizePtr, nextSize, file, line);
        return VOID_VALUE;
      }
      case '__cv_sort_int':
      case '__cv_sort_ll':
      case '__cv_sort_double':
      case '__cv_reverse_int':
      case '__cv_reverse_ll':
      case '__cv_reverse_double': {
        this.requireArgs(name, args, 2, file, line);
        const ptr = this.asPointer(args[0], file, line);
        const count = Math.max(0, intOf(args[1], file, line));
        if (ptr.id === null) return VOID_VALUE;
        const obj = this.heap.get(ptr.id, loc);
        const values: CValue[] = [];
        for (let i = 0; i < count; i += 1) values.push(this.heap.readElement(obj, ptr.off + i, loc));
        if (name.startsWith('__cv_sort')) {
          values.sort((a, b) => numOf(a, file, line) - numOf(b, file, line));
        } else {
          values.reverse();
        }
        for (let i = 0; i < count; i += 1) this.heap.writeElement(obj, ptr.off + i, values[i], loc);
        return VOID_VALUE;
      }
      case '__cv_vec_push_str': {
        this.requireArgs(name, args, 3, file, line);
        const arrayPtr = this.asPointer(args[0], file, line);
        const sizePtr = this.asPointer(args[1], file, line);
        if (arrayPtr.id === null || sizePtr.id === null) return VOID_VALUE;
        const text = this.readStringValue(args[2], file, line);
        if (utf8ByteLength(text) + 1 > 64) {
          fail(file, line, '字符串超出动画槽容量（最多 63 字节）', '请改用真实编译器运行，或缩短字符串。');
        }
        const size = this.readIntPointer(sizePtr, file, line);
        this.writeStringElement(arrayPtr, size, text, file, line);
        this.writeIntPointer(sizePtr, size + 1, file, line);
        return VOID_VALUE;
      }
      case 'atoi': {
        this.requireArgs(name, args, 1, file, line);
        const text = this.readStringValue(args[0], file, line);
        const match = /^[\s]*([+-]?\d+)/.exec(text);
        return num(match ? parseExactIntegerText(match[1], 10, file, line) : 0, { kind: 'int' });
      }
      case 'malloc': {
        this.requireArgs(name, args, 1, file, line);
        const size = intOf(args[0], file, line);
        if (size <= 0) fail(file, line, 'malloc 的字节数必须大于 0', '请检查申请大小。');
        const pointer = this.heap.allocateHeapBytes(size, {
          frameDepth: this.frames.length > 0 ? this.frames[this.frames.length - 1].depth : -1,
          loc,
        });
        this.record('alloc', file, line);
        return pointer;
      }
      case 'calloc': {
        this.requireArgs(name, args, 2, file, line);
        const count = intOf(args[0], file, line);
        const size = intOf(args[1], file, line);
        if (count <= 0 || size <= 0) fail(file, line, 'calloc 的元素个数与大小必须大于 0', '请检查申请大小。');
        const pointer = this.heap.allocateHeapBytes(count * size, {
          frameDepth: this.frames.length > 0 ? this.frames[this.frames.length - 1].depth : -1,
          loc,
        });
        this.record('alloc', file, line);
        return pointer;
      }
      case 'realloc': {
        this.requireArgs(name, args, 2, file, line);
        const pointer = this.asPointer(args[0], file, line);
        const size = intOf(args[1], file, line);
        if (pointer.id === null) {
          return this.callBuiltin('malloc', [num(Math.max(1, size), { kind: 'long', unsigned: true })], file, line);
        }
        const obj = this.heap.get(pointer.id, loc);
        if (!obj.isHeap) fail(file, line, 'realloc 了非堆内存', '请只对 malloc/calloc/realloc 返回的指针使用。');
        if (size <= 0) {
          this.heap.destroy(pointer.id, loc);
          this.record('free', file, line);
          return nullPtr();
        }
        obj.byteSize = size;
        if (obj.elems) {
          const elemType = obj.elemType ?? pointer.elem;
          const nextCount = Math.max(1, Math.floor(size / Math.max(1, sizeofType(elemType))));
          while (obj.elems.length < nextCount) {
            if (elemType.kind === 'array' || elemType.kind === 'struct') {
              const child = this.heap.allocateVariable(elemType, {
                frameDepth: obj.frameDepth,
                isHeap: true,
                loc,
              });
              if (child.k === 'obj') {
                obj.ownedIds = obj.ownedIds ?? [];
                obj.ownedIds.push(child.id);
              }
              obj.elems.push(child);
            } else {
              obj.elems.push(defaultValue(elemType));
            }
          }
          while (obj.elems.length > nextCount) {
            const removedValue = obj.elems.pop();
            if (removedValue && removedValue.k === 'obj') this.heap.destroyIfAlive(removedValue.id);
          }
          obj.cap = nextCount;
          obj.dims = [nextCount];
          obj.type = typeName({ kind: 'array', base: elemType, dims: [nextCount] });
        }
        this.heap.touch(obj);
        this.record('alloc', file, line);
        return pointer;
      }
      case 'free': {
        this.requireArgs(name, args, 1, file, line);
        const pointer = this.asPointer(args[0], file, line);
        if (pointer.id === null) return VOID_VALUE;
        const obj = this.heap.objects.get(pointer.id);
        if (!obj) fail(file, line, '释放了不存在的对象', '这通常是解释器内部错误。');
        if (!obj.alive) {
          fail(file, line, '重复释放已经 free/delete 的内存', '请检查是否对同一指针调用了两次 free，或存在两个指向同一块的指针。');
        }
        if (!obj.isHeap) fail(file, line, 'free 了非堆内存', 'free 只能释放 malloc/calloc/realloc 分配的内存；new 请用 delete。');
        if (obj.origin === 'new') fail(file, line, 'free 了 new 分配的内存', 'new 分配的对象请使用 delete 释放。');
        this.heap.destroy(pointer.id, loc);
        this.record('free', file, line);
        return VOID_VALUE;
      }
      default:
        fail(file, line, `未实现的内建函数 ${name}`, '请检查函数名。');
    }
  }

  private readIntPointer(pointer: PtrValue, file: string, line: number): number {
    if (pointer.id === null) return 0;
    const obj = this.heap.get(pointer.id, { file, line });
    if (obj.scalar) return intOf(obj.scalar, file, line);
    return intOf(this.heap.readElement(obj, pointer.off, { file, line }), file, line);
  }

  private readStringElement(pointer: PtrValue, index: number, file: string, line: number): string {
    if (pointer.id === null) return '';
    return this.heap.readCString(makePtr(pointer.id, pointer.off + index * 64, { kind: 'char' }), { file, line });
  }

  private writeStringElement(pointer: PtrValue, index: number, text: string, file: string, line: number): void {
    if (pointer.id === null) return;
    if (utf8ByteLength(text) + 1 > 64) {
      fail(file, line, '字符串超出动画槽容量（最多 63 字节）', '请改用真实编译器运行，或缩短字符串。');
    }
    this.writeStringThroughPointer(makePtr(pointer.id, pointer.off + index * 64, { kind: 'char' }), text, file, line);
  }

  private writeIntPointer(pointer: PtrValue, value: number, file: string, line: number): void {
    if (pointer.id === null) return;
    const obj = this.heap.get(pointer.id, { file, line });
    if (obj.scalar) {
      obj.scalar = num(value, { kind: 'int' });
      this.heap.touch(obj);
    } else {
      this.heap.writeElement(obj, pointer.off, num(value, { kind: 'int' }), { file, line });
    }
  }

  private requireArgs(name: string, args: CValue[], min: number, file: string, line: number): void {
    if (args.length < min) {
      fail(file, line, `${name} 需要至少 ${min} 个参数，实际传入 ${args.length} 个`, '请检查调用。');
    }
  }

  /** 读取 cin 的下一个空白分隔 token；没有更多输入返回 null。 */
  private nextCppToken(): string | null {
    const text = this.stdinText;
    let index = this.stdinPos;
    while (index < text.length && /\s/.test(text[index])) index += 1;
    if (index >= text.length) {
      this.stdinPos = index;
      return null;
    }
    const start = index;
    while (index < text.length && !/\s/.test(text[index])) index += 1;
    this.stdinPos = index;
    return text.slice(start, index);
  }

  private writeScanValue(pointer: PtrValue, spec: ScanSpec, text: string, file: string, line: number): void {    const loc = { file, line };
    switch (spec.conv) {
      case 'd':
      case 'i':
      case 'u':
      case 'x':
      case 'X': {
        let value: number;
        if (spec.conv === 'x' || spec.conv === 'X') {
          value = parseExactIntegerText(text, 16, file, line);
        } else if (spec.conv === 'i') {
          value = parseExactIntegerText(text, 0, file, line);
        } else {
          value = parseExactIntegerText(text, 10, file, line);
        }
        const type: CType =
          spec.length === 'll'
            ? { kind: 'llong', unsigned: spec.conv === 'u' }
            : spec.length === 'l'
              ? { kind: 'long', unsigned: spec.conv === 'u' }
              : spec.length === 'h'
                ? { kind: 'short', unsigned: spec.conv === 'u' }
                : { kind: 'int', unsigned: spec.conv === 'u' };
        this.storeThroughPointer(pointer, type, num(value, type), file, line);
        return;
      }
      case 'f':
      case 'e':
      case 'g':
      case 'E':
      case 'G': {
        const type: CType = spec.length === 'l' ? { kind: 'double' } : { kind: 'float' };
        this.storeThroughPointer(pointer, type, num(parseFloat(text), type), file, line);
        return;
      }
      case 'c': {
        const code = utf8Encode(text)[0] ?? 0;
        this.storeThroughPointer(pointer, { kind: 'char' }, num(code, { kind: 'char' }), file, line);
        return;
      }
      case 's': {
        this.writeStringThroughPointer(pointer, text, file, line);
        return;
      }
      default:
        fail(file, line, `scanf 暂不支持 %${spec.conv} 格式`, '支持 %d %ld %lld %u %f %lf %c %s %x。');
    }
  }

  // =========================================================================
  // 静态类型推导（用于 sizeof）
  // =========================================================================

  private staticType(expr: Expr, frame: FrameState | null): CType {
    switch (expr.t) {
      case 'num':
        return expr.ctype;
      case 'str':
        return expr.ctype;
      case 'ident': {
        const cell = this.lookupCell(expr.name, frame);
        if (cell) return cell.type;
        return { kind: 'func' };
      }
      case 'unary': {
        if (expr.op === '&') return ptrTo(this.staticType(expr.expr, frame));
        if (expr.op === '*') {
          const inner = this.staticType(expr.expr, frame);
          if (inner.kind === 'ptr') return inner.base ?? { kind: 'void' };
          return { kind: 'int' };
        }
        if (expr.op === 'pre++' || expr.op === 'pre--') return this.staticType(expr.expr, frame);
        return { kind: 'int' };
      }
      case 'postfix':
        return this.staticType(expr.expr, frame);
      case 'binary': {
        if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(expr.op)) return { kind: 'int' };
        const left = this.staticType(expr.left, frame);
        const right = this.staticType(expr.right, frame);
        if (left.kind === 'ptr') return left;
        if (right.kind === 'ptr') return right;
        if (left.kind === 'double' || right.kind === 'double') return { kind: 'double' };
        if (left.kind === 'float' || right.kind === 'float') return { kind: 'float' };
        return { kind: 'int' };
      }
      case 'assign':
        return this.staticType(expr.target, frame);
      case 'cond':
        return this.staticType(expr.then, frame);
      case 'comma':
        return this.staticType(expr.right, frame);
      case 'cast':
        return expr.type;
      case 'sizeofType':
      case 'sizeofExpr':
        return { kind: 'long', unsigned: true };
      case 'index': {
        const base = this.staticType(expr.base, frame);
        if (base.kind === 'array') return arrayElemType(base) ?? { kind: 'int' };
        if (base.kind === 'ptr') return base.base ?? { kind: 'int' };
        return { kind: 'int' };
      }
      case 'member': {
        const base = this.staticType(expr.base, frame);
        let structType: CType | null = null;
        if (expr.arrow && base.kind === 'ptr') structType = base.base ?? null;
        else structType = base;
        const def = structType?.struct;
        const field = def?.fields.find((item) => item.name === expr.name);
        if (field) return field.type;
        return { kind: 'int' };
      }
      case 'call': {
        if (expr.callee.t === 'ident') {
          const fn = this.functions.get(expr.callee.name);
          if (fn) return fn.retType;
          if (expr.callee.name === 'malloc' || expr.callee.name === 'calloc') return ptrTo({ kind: 'void' });
          if (expr.callee.name === 'strcpy') return ptrTo({ kind: 'char' });
        }
        return { kind: 'int' };
      }
      case 'new':
        return expr.type.kind === 'array' ? ptrTo(expr.type.base ?? { kind: 'int' }) : ptrTo(expr.type);
      case 'delete':
        return { kind: 'void' };
      case 'initList':
        return { kind: 'void' };
      default:
        return { kind: 'int' };
    }
  }
}

/** 对外的“计算某个值的显示类型”，内部使用 */
function valueTypeOf(value: CValue): CType {
  switch (value.k) {
    case 'num':
      return value.t;
    case 'ptr':
      return { kind: 'ptr', base: value.elem };
    case 'obj':
      return value.t;
    case 'fn':
      return { kind: 'func' };
    default:
      return { kind: 'void' };
  }
}

function isFloatType(type: CType): boolean {
  return type.kind === 'float' || type.kind === 'double';
}

function isIntegerType(type: CType): boolean {
  return (
    type.kind === 'char' ||
    type.kind === 'short' ||
    type.kind === 'int' ||
    type.kind === 'long' ||
    type.kind === 'llong' ||
    type.kind === 'bool' ||
    type.kind === 'enum'
  );
}

/** 执行程序并返回轨迹；不抛异常（顶层 runC 仍会再兜底） */
export function executeProgram(options: ExecOptions): Trace {
  return new Interp(options).run();
}
