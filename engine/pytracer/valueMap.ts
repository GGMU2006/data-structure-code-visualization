/**
 * 协议值 → shared/trace.ts 值模型。
 *
 * tracer.py 只负责「观察」：对象 id、内容、每步增量都由它计算；
 * 这里负责形状收敛（补默认值、过滤损坏数据），保证交给渲染层的
 * Val / Obj / Frame / Step 严格符合契约，且异常数据不会让引擎抛错。
 */

import type {
  Frame,
  FrameVar,
  Obj,
  ObjKind,
  Prim,
  Step,
  StepKind,
  Val,
  VarScope,
} from '../../shared/trace';
import {
  isObjKind,
  isStepKind,
  isVarScope,
  isWireVal,
  type StepMessage,
  type WireFrame,
  type WireObj,
  type WireVal,
} from './protocol';

function asFinite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function addrOf(id: number): string {
  return `@0x${id.toString(16).toUpperCase().padStart(2, '0')}`;
}

/** 协议值 → Prim / Ref；无法识别时给出占位 Prim，保证不崩 */
export function toVal(wire: unknown): Val {
  if (isWireVal(wire)) {
    if (wire[0] === 1) return { k: 'ref', id: wire[1] };
    return { k: 'prim', t: wire[1], v: wire[2] } satisfies Prim;
  }
  return { k: 'prim', t: '?', v: '?' };
}

function toVars(raw: unknown): FrameVar[] {
  if (!Array.isArray(raw)) return [];
  const vars: FrameVar[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const name = asString(record.name);
    if (!name) continue;
    const scope: VarScope = isVarScope(record.scope) ? record.scope : 'local';
    vars.push({ name, val: toVal(record.val), scope });
  }
  return vars;
}

/** 协议帧 → Frame；depth 由顺序保证 0 起连续 */
export function toFrame(wire: WireFrame, depth: number): Frame {
  return {
    depth,
    fn: asString(wire?.fn, '<module>'),
    line: Math.max(1, Math.trunc(asFinite(wire?.line, 1))),
    file: asString(wire?.file),
    vars: toVars(wire?.vars),
  };
}

/** 协议对象 → Obj（内容全量，非深合并） */
export function toObj(wire: WireObj): Obj | null {
  if (!wire || typeof wire !== 'object') return null;
  const id = Math.trunc(asFinite(wire.id, NaN));
  if (!Number.isFinite(id)) return null;
  const kind: ObjKind = isObjKind(wire.kind) ? wire.kind : 'array';
  const obj: Obj = {
    id,
    ver: Math.max(0, Math.trunc(asFinite(wire.ver, 0))),
    kind,
    type: asString(wire.type, kind),
    addr: asString(wire.addr) || addrOf(id),
    alive: true,
  };
  if (Array.isArray(wire.elems)) obj.elems = wire.elems.map(toVal);
  if (Array.isArray(wire.rows)) {
    obj.rows = wire.rows
      .filter((row): row is WireVal[] => Array.isArray(row))
      .map((row) => row.map(toVal));
  }
  if (wire.fields && typeof wire.fields === 'object') {
    // 用无原型对象承载用户字典键，避免 "__proto__" 之类的键污染原型链
    const fields: Record<string, Val> = Object.create(null) as Record<string, Val>;
    for (const [key, value] of Object.entries(wire.fields)) fields[key] = toVal(value);
    obj.fields = fields;
  }
  const cap = asFinite(wire.cap, NaN);
  if (Number.isFinite(cap) && cap >= 0) obj.cap = Math.trunc(cap);
  if (typeof wire.tag === 'string' && wire.tag) obj.tag = wire.tag;
  return obj;
}

/** 协议步 → Step；i 用调用方给的序号，保证连续 */
export function toStep(message: StepMessage, index: number): Step {
  const frames: Frame[] = Array.isArray(message.frames)
    ? message.frames.map((frame, offset) => toFrame(frame, offset))
    : [];
  const dirtyById = new Map<number, Obj>();
  for (const raw of Array.isArray(message.dirty) ? message.dirty : []) {
    const obj = toObj(raw);
    if (obj) dirtyById.set(obj.id, obj);
  }
  const removed: number[] = [];
  const seenRemoved = new Set<number>();
  for (const raw of Array.isArray(message.removed) ? message.removed : []) {
    const id = Math.trunc(asFinite(raw, NaN));
    if (Number.isFinite(id) && !seenRemoved.has(id)) {
      seenRemoved.add(id);
      removed.push(id);
    }
  }
  const kind: StepKind = isStepKind(message.kind) ? message.kind : 'line';
  const step: Step = {
    i: index,
    file: asString(message.file),
    line: Math.max(1, Math.trunc(asFinite(message.line, 1))),
    kind,
    frames,
    dirty: [...dirtyById.values()],
    removed,
  };
  if (typeof message.out === 'string' && message.out) step.out = message.out;
  return step;
}
