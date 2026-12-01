/**
 * Python 追踪器（tracer.py）与 TypeScript 引擎之间的 NDJSON 协议。
 *
 * 每行一条 JSON，行首带 `@@CV@@` 前缀，避免与用户打印混淆：
 *
 *   @@CV@@{"type":"hello","protocol":1,"python":"3.12.10","files":[{"id":"main.py","path":"..."}]}
 *   @@CV@@{"type":"step","i":0,"file":"main.py","line":3,"kind":"line","frames":[...],
 *           "dirty":[...],"removed":[],"out":"..."}
 *   @@CV@@{"type":"done","steps":42,"truncated":false,"limitsHit":null,
 *           "outputBytes":123,"error":null,"out":"尾部输出"}
 *
 * 值是紧凑的二元组，减少大轨迹的传输体积：
 * - Prim：`[0, 显示类型, 显示值]`
 * - Ref ：`[1, 对象 id]`
 *
 * 本文件只做「行解析 + 形状校验」，把协议值翻译成 shared/trace.ts 的 Val/Obj/Step
 * 的工作放在 valueMap.ts。
 */

import type { ObjKind, StepKind, VarScope } from '../../shared/trace';

export const PROTOCOL_PREFIX = '@@CV@@';

/** 协议版本号；与 tracer.py 的 PROTOCOL_VERSION 保持一致 */
export const PROTOCOL_VERSION = 1;

export type WireVal = [0, string, string] | [1, number];

export interface WireVar {
  name: string;
  val: WireVal;
  scope: VarScope;
}

export interface WireFrame {
  depth: number;
  fn: string;
  line: number;
  file: string;
  vars: WireVar[];
}

export interface WireObj {
  id: number;
  ver: number;
  kind: ObjKind;
  type: string;
  elems?: WireVal[];
  rows?: WireVal[][];
  fields?: Record<string, WireVal>;
  addr?: string;
  cap?: number;
  tag?: string;
  alive?: boolean;
}

export interface WireFileRef {
  id: string;
  path: string;
}

export interface HelloMessage {
  type: 'hello';
  protocol: number;
  python: string;
  files: WireFileRef[];
}

export interface StepMessage {
  type: 'step';
  i: number;
  file: string;
  line: number;
  kind: StepKind;
  frames: WireFrame[];
  dirty: WireObj[];
  removed: number[];
  out?: string;
}

export interface DoneMessage {
  type: 'done';
  steps: number;
  truncated?: boolean;
  limitsHit?: string | null;
  outputBytes?: number;
  out?: string;
  error?: {
    kind?: string;
    file?: string;
    line?: number;
    message?: string;
    hint?: string;
  } | null;
}

export type TraceMessage = HelloMessage | StepMessage | DoneMessage;

const STEP_KINDS: readonly StepKind[] = ['line', 'call', 'return', 'alloc', 'free', 'io', 'error', 'end'];
const OBJ_KINDS: readonly ObjKind[] = [
  'scalar',
  'array',
  'matrix',
  'struct',
  'node',
  'list',
  'stack',
  'queue',
  'string',
  'heapobj',
  'pyobj',
];
const VAR_SCOPES: readonly VarScope[] = ['local', 'param', 'global'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isWireVal(value: unknown): value is WireVal {
  if (!Array.isArray(value) || value.length < 2) return false;
  if (value[0] === 0) return typeof value[1] === 'string' && typeof value[2] === 'string';
  if (value[0] === 1) return typeof value[1] === 'number' && Number.isFinite(value[1]);
  return false;
}

export function isStepKind(value: unknown): value is StepKind {
  return typeof value === 'string' && (STEP_KINDS as readonly string[]).includes(value);
}

export function isObjKind(value: unknown): value is ObjKind {
  return typeof value === 'string' && (OBJ_KINDS as readonly string[]).includes(value);
}

export function isVarScope(value: unknown): value is VarScope {
  return typeof value === 'string' && (VAR_SCOPES as readonly string[]).includes(value);
}

/** 解析一行协议输出；不是协议行或 JSON 损坏时返回 null（由调用方忽略/计数） */
export function parseProtocolLine(line: string): TraceMessage | null {
  if (!line.startsWith(PROTOCOL_PREFIX)) return null;
  const raw = line.slice(PROTOCOL_PREFIX.length).trim();
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  const type = data.type;
  if (type === 'hello') {
    return {
      type: 'hello',
      protocol: typeof data.protocol === 'number' ? data.protocol : PROTOCOL_VERSION,
      python: typeof data.python === 'string' ? data.python : '',
      files: Array.isArray(data.files)
        ? data.files.filter(isRecord).map((item) => ({
            id: String(item.id ?? ''),
            path: String(item.path ?? ''),
          }))
        : [],
    };
  }
  if (type === 'step') {
    if (typeof data.i !== 'number' || !Number.isFinite(data.i)) return null;
    return {
      type: 'step',
      i: data.i,
      file: typeof data.file === 'string' ? data.file : '',
      line: typeof data.line === 'number' && Number.isFinite(data.line) ? data.line : 1,
      kind: isStepKind(data.kind) ? data.kind : 'line',
      frames: Array.isArray(data.frames) ? (data.frames as WireFrame[]) : [],
      dirty: Array.isArray(data.dirty) ? (data.dirty as WireObj[]) : [],
      removed: Array.isArray(data.removed)
        ? data.removed.filter((id): id is number => typeof id === 'number' && Number.isFinite(id))
        : [],
      out: typeof data.out === 'string' ? data.out : undefined,
    };
  }
  if (type === 'done') {
    const rawError = isRecord(data.error)
      ? {
          kind: typeof data.error.kind === 'string' ? data.error.kind : undefined,
          file: typeof data.error.file === 'string' ? data.error.file : undefined,
          line:
            typeof data.error.line === 'number' && Number.isFinite(data.error.line)
              ? data.error.line
              : undefined,
          message: typeof data.error.message === 'string' ? data.error.message : undefined,
          hint: typeof data.error.hint === 'string' ? data.error.hint : undefined,
        }
      : null;
    return {
      type: 'done',
      steps: typeof data.steps === 'number' && Number.isFinite(data.steps) ? data.steps : 0,
      truncated: data.truncated === true,
      limitsHit: typeof data.limitsHit === 'string' ? data.limitsHit : null,
      outputBytes:
        typeof data.outputBytes === 'number' && Number.isFinite(data.outputBytes)
          ? data.outputBytes
          : 0,
      out: typeof data.out === 'string' ? data.out : undefined,
      error: rawError,
    };
  }
  return null;
}
