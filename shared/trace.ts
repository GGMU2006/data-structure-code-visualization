/**
 * 轨迹（Trace）数据模型 —— 引擎与渲染层之间的唯一契约。
 *
 * 设计要点：
 * - 首步全量、后续步增量（dirty/removed），保证拖动进度条时回退开销与脏对象数量成正比；
 * - 指针/别名使用符号化引用（ref -> ObjId），从不暴露真实地址，避免不同语言语义泄漏；
 * - 语义高亮通过 explain（kind/note/focus）传递，由源码中的 `@note/@kind/@focus` 指令或引擎推断产生。
 */

export type ObjId = number;

export type PrimKind = 'int' | 'float' | 'char' | 'bool' | 'string' | 'null' | 'enum' | 'func' | 'class';

export interface Prim {
  k: 'prim';
  /** 显示类型，如 int、char、double、const char* */
  t: string;
  /** 显示值（已格式化，如 42、3.14、"abc"、nullptr） */
  v: string;
}

export interface Ref {
  k: 'ref';
  id: ObjId;
}

export type Val = Prim | Ref;

export type VarScope = 'local' | 'param' | 'global';

export interface FrameVar {
  name: string;
  val: Val;
  scope: VarScope;
  /** 稳定绑定 id；同名变量/不同调用/嵌套作用域据此区分面板 */
  bindingId?: string;
  /**
   * 引擎降级产生的逻辑类型（如 vector<string>）。
   * 来自可追溯的转换元数据，按声明位置绑定到具体容器；不是按变量名推测。
   */
  logicalType?: string;
  /** 该容器的逻辑长度伴随变量绑定 id（同一作用域成对声明），用于精确取 size */
  sizeBindingId?: string;
}

export interface Frame {
  depth: number;
  fn: string;
  line: number;
  file: string;
  vars: FrameVar[];
}

export type ObjKind =
  | 'scalar'
  | 'array'
  | 'matrix'
  | 'vector'
  | 'struct'
  | 'node'
  | 'list'
  | 'stack'
  | 'queue'
  | 'string'
  | 'heapobj'
  | 'pyobj';

export interface Obj {
  id: ObjId;
  /** 版本号：每次内容变化 +1，渲染层据此做过渡动画 */
  ver: number;
  kind: ObjKind;
  /** 显示类型，如 int[9]、struct ListNode、list[int] */
  type: string;
  elems?: Val[];
  rows?: Val[][];
  /** 新二维模型：外层行对象 id；与 rows（单元格内容）区分 */
  rowIds?: ObjId[];
  fields?: Record<string, Val>;
  /** 符号化地址，如 @0x1A */
  addr?: string;
  alive: boolean;
  /** 渲染提示：huffman / thread / bucket / ... */
  tag?: string;
  /** 容量（数组/栈/队列），用于绘制未使用槽位 */
  cap?: number;
}

export type StepKind = 'line' | 'call' | 'return' | 'alloc' | 'free' | 'io' | 'error' | 'end';

/** 一次数组/表格元素访问（读或写），用于“走到哪里/哪里被改”高亮。 */
export interface Touch {
  objId: number;
  /** 一维下标 [i] 或二维坐标 [row, col] */
  at: number[];
  kind: 'read' | 'write';
}

export type ExplainKind = 'compare' | 'swap' | 'write' | 'visit' | 'select' | 'prune' | 'answer';

export interface Explain {
  kind?: ExplainKind;
  /** 该步对应的中文解说（来自 @note 指令或引擎推断） */
  note?: string;
  /** 需要强调的变量名或单元格路径，如 ["i", "dp[2][3]"] */
  focus?: string[];
}

export interface Step {
  i: number;
  file: string;
  line: number;
  kind: StepKind;
  frames: Frame[];
  /** 自上一帧以来发生变化的对象（全量字段，非深合并） */
  dirty: Obj[];
  /** 自上一帧以来被销毁的对象 id */
  removed: ObjId[];
  /** 最新输出文本（增量，追加到输出控制台） */
  out?: string;
  explain?: Explain;
  /** 本步访问/修改过的数组或表格单元格（引擎能力，Python 暂不提供） */
  touches?: Touch[];
}

export interface TraceFileInfo {
  id: string;
  path: string;
}

export interface TraceMeta {
  language: 'c' | 'cpp' | 'python';
  files: TraceFileInfo[];
  /** 轨迹是否被预算截断 */
  truncated?: boolean;
  /** 完整执行是否走到结束（录制截断不影响该值） */
  completed?: boolean;
  /** stdout 是否因 maxOutputBytes 被截断 */
  outputTruncated?: boolean;
  /** 触发预算的限制名，如 "steps" | "time" | "depth" */
  limitsHit?: string;
}

export interface TraceError {
  file: string;
  line: number;
  message: string;
  hint?: string;
}

export interface TraceStats {
  steps: number;
  maxDepth: number;
  writes: number;
  swaps: number;
  compares: number;
  outputBytes: number;
}

export interface Trace {
  meta: TraceMeta;
  steps: Step[];
  /** 完整 stdout（受 maxOutputBytes 限制）；即使轨迹停止录制也会保留 */
  output?: string;
  error?: TraceError;
  stats?: TraceStats;
}

/** 渲染层用于随机访问任意步骤的对象仓库 */
export interface TraceView {
  readonly steps: Step[];
  /** 合并到第 index 步（含）时的对象表 */
  objectAt(index: number): ReadonlyMap<ObjId, Obj>;
  /** 合并到第 index 步的开销统计 */
  objectVersionAt(index: number): number;
}

/**
 * 构建可随机访问的轨迹视图：一次性正向累积每一步的对象快照索引，
 * 快照用「父快照 + 脏对象补丁」的持久化链表示，避免每步都复制整张表。
 */
export function createTraceView(trace: Trace): TraceView {
  const steps = trace.steps;
  const CHECKPOINT_STRIDE = 64;
  const checkpoints = new Map<number, ReadonlyMap<ObjId, Obj>>();
  let lastIndex = -1;
  let lastMap: ReadonlyMap<ObjId, Obj> = new Map();

  function applyStep(map: Map<ObjId, Obj>, index: number): void {
    const step = steps[index];
    if (!step) return;
    for (const obj of step.dirty) map.set(obj.id, obj);
    for (const id of step.removed) map.delete(id);
  }

  function snapshotAt(index: number): ReadonlyMap<ObjId, Obj> {
    if (lastIndex === index) return lastMap;
    const checkpointIndex = Math.floor(index / CHECKPOINT_STRIDE) * CHECKPOINT_STRIDE;
    let base = checkpoints.get(checkpointIndex);
    if (!base) {
      const map = new Map<ObjId, Obj>();
      for (let i = 0; i <= checkpointIndex; i += 1) applyStep(map, i);
      base = map;
      checkpoints.set(checkpointIndex, base);
    }
    const map = new Map(base);
    for (let i = checkpointIndex + 1; i <= index; i += 1) applyStep(map, i);
    lastIndex = index;
    lastMap = map;
    return lastMap;
  }

  return {
    steps,
    objectAt(index: number) {
      if (index < 0) return new Map();
      return snapshotAt(Math.min(index, steps.length - 1));
    },
    objectVersionAt(index: number) {
      if (index < 0) return 0;
      return steps[Math.min(index, steps.length - 1)]?.i ?? 0;
    },
  };
}

/** 从首帧到第 index 步的纯文本输出 */
export function outputAt(steps: Step[], index: number): string {
  let out = '';
  for (let i = 0; i <= index && i < steps.length; i += 1) {
    const chunk = steps[i].out;
    if (chunk) out += chunk;
  }
  return out;
}

/** 粗略统计：供播放页展示 */
export function computeStats(steps: Step[], outputBytes = 0): TraceStats {
  let maxDepth = 0;
  let writes = 0;
  let swaps = 0;
  let compares = 0;
  for (const step of steps) {
    if (step.frames.length > maxDepth) maxDepth = step.frames.length;
    const kind = step.explain?.kind;
    if (kind === 'write') writes += 1;
    else if (kind === 'swap') swaps += 1;
    else if (kind === 'compare') compares += 1;
  }
  return { steps: steps.length, maxDepth, writes, swaps, compares, outputBytes };
}

/** 校验轨迹基本完整性，内容一致性测试与运行时都会调用 */
export function validateTrace(trace: Trace): string[] {
  const issues: string[] = [];
  if (!trace.meta || !Array.isArray(trace.meta.files)) issues.push('meta.files 缺失');
  if (!Array.isArray(trace.steps) || trace.steps.length === 0) issues.push('轨迹为空');
  const ids = new Set(trace.meta?.files?.map((f) => f.id) ?? []);
  const known = new Set<ObjId>();
  trace.steps.forEach((step, index) => {
    if (step.i !== index) issues.push(`第 ${index} 步的 i 字段不连续`);
    if (!Number.isFinite(step.line) || step.line < 1) issues.push(`第 ${index} 步缺少合法行号`);
    if (ids.size > 0 && step.file && !ids.has(step.file)) issues.push(`第 ${index} 步引用了未知文件 ${step.file}`);
    for (const obj of step.dirty) {
      if (!Number.isFinite(obj.id)) issues.push(`第 ${index} 步包含非法对象 id`);
      known.add(obj.id);
    }
    for (const id of step.removed) {
      if (!known.has(id)) issues.push(`第 ${index} 步移除了未定义对象 ${id}`);
    }
  });
  return issues;
}
