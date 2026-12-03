/** 从轨迹步骤里解析面板数据源的通用工具。 */

import type { FrameVar, Obj, ObjId, Step, Val } from '@shared/trace';
import type { PanelSpec } from '@shared/scene';

export function findVar(step: Step, name: string, bindingId?: string): FrameVar | undefined {
  const hash = name.indexOf('#');
  const baseName = hash >= 0 ? name.slice(0, hash) : name;
  const key = bindingId ?? (hash >= 0 ? name.slice(hash + 1) : undefined);
  if (key) {
    for (let i = step.frames.length - 1; i >= 0; i -= 1) {
      const found = step.frames[i]?.vars.find((variable) => variable.bindingId === key);
      if (found) return found;
    }
  }
  for (let i = step.frames.length - 1; i >= 0; i -= 1) {
    const found = step.frames[i]?.vars.find((variable) => variable.name === baseName);
    if (found) return found;
  }
  return undefined;
}

export function findPanelVar(step: Step, spec: PanelSpec): FrameVar | undefined {
  return findVar(step, spec.variableName ?? spec.id, spec.bindingId);
}

export function deref(objects: ReadonlyMap<ObjId, Obj>, value: Val | undefined): Obj | undefined {
  if (!value || value.k !== 'ref') return undefined;
  return objects.get(value.id);
}

export function panelValue(
  step: Step,
  objects: ReadonlyMap<ObjId, Obj>,
  name: string,
): { value: Val | undefined; obj: Obj | undefined; missing: boolean } {
  const variable = findVar(step, name);
  if (!variable) return { value: undefined, obj: undefined, missing: true };
  return { value: variable.val, obj: deref(objects, variable.val), missing: false };
}

export function formatValue(value: Val | undefined): string {
  if (!value) return '—';
  if (value.k === 'prim') return value.v;
  return '→';
}

export function primitiveText(value: Val | undefined): string | undefined {
  return value && value.k === 'prim' ? value.v : undefined;
}

export function numericValue(value: Val | undefined): number | undefined {
  if (!value || value.k !== 'prim') return undefined;
  const parsed = Number(value.v);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** 沿指针字段遍历链表，返回对象序列；检测环。 */
export function walkLinks(
  objects: ReadonlyMap<ObjId, Obj>,
  start: Val | undefined,
  field: string,
  max = 64,
): { ids: number[]; objs: Obj[]; cycleTo: number | null } {
  const ids: number[] = [];
  const objs: Obj[] = [];
  const seen = new Set<number>();
  let current = deref(objects, start);
  let cycleTo: number | null = null;
  while (current && ids.length < max) {
    if (seen.has(current.id)) {
      cycleTo = current.id;
      break;
    }
    seen.add(current.id);
    ids.push(current.id);
    objs.push(current);
    const next = current.fields?.[field];
    current = next && next.k === 'ref' ? objects.get(next.id) : undefined;
  }
  return { ids, objs, cycleTo };
}

/** 为一个结构体对象挑选“数据字段”（第一个非指针字段）。 */
export function structLabel(obj: Obj, preferred: string[] = ['data', 'val', 'value', 'key', 'weight', 'w']): string {
  if (obj.kind === 'array' || obj.kind === 'matrix') return obj.type;
  for (const name of preferred) {
    const text = primitiveText(obj.fields?.[name]);
    if (text !== undefined) return text;
  }
  const first = obj.fields ? Object.entries(obj.fields).find(([, value]) => value.k === 'prim') : undefined;
  return first ? (first[1] as { v: string }).v : obj.addr ?? '?';
}

/** 检测结构体字段里哪两个是二叉树的左右孩子（兼容 lchild/rchild 与 left/right 写法）。 */
export function detectChildFields(sample: Obj | undefined): { left: string; right: string } {
  const fields = sample?.fields ? Object.keys(sample.fields) : [];
  const pick = (candidates: string[], fallback: string) =>
    candidates.find((name) => fields.includes(name)) ?? fallback;
  return {
    left: pick(['lchild', 'left', 'lch', 'L', 'lc'], 'lchild'),
    right: pick(['rchild', 'right', 'rch', 'R', 'rc'], 'rchild'),
  };
}

export function detectField(sample: Obj | undefined, candidates: string[], fallback: string): string {
  const fields = sample?.fields ? Object.keys(sample.fields) : [];
  return candidates.find((name) => fields.includes(name)) ?? fallback;
}

export function objSize(obj: Obj | undefined): number {
  if (!obj) return 0;
  if (obj.elems) return obj.elems.length;
  if (obj.rows) return obj.rows.length;
  if (obj.fields) return Object.keys(obj.fields).length;
  return 0;
}

export function isNullValue(value: Val | undefined): boolean {
  return !value || (value.k === 'prim' && (value.v === 'null' || value.v === 'NULL' || value.v === 'nullptr'));
}
