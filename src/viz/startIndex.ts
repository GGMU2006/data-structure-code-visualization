/** 选择一个“有内容可看”的起始步骤：避免开场停在变量尚未声明/全零的空面板上。 */

import type { PanelSpec } from '@shared/scene';
import type { Obj, ObjId, Step, Trace } from '@shared/trace';
import { findVar, numericValue } from './data';

const MAX_SCAN = 900;

function resolveCount(step: Step, spec: PanelSpec): number | undefined {
  const option = spec.options.count;
  if (!option) return undefined;
  const text = option.trim();
  const numeric = Number(text);
  if (Number.isFinite(numeric)) return numeric;
  const arithmetic = /^([A-Za-z_]\w*)\s*([+-])\s*(\d+)$/.exec(text);
  if (arithmetic) {
    const base = numericValue(findVar(step, arithmetic[1])?.val);
    if (base === undefined) return undefined;
    return arithmetic[2] === '+' ? base + Number(arithmetic[3]) : base - Number(arithmetic[3]);
  }
  return numericValue(findVar(step, text)?.val);
}

function hasNonZero(elems: ReadonlyArray<import('@shared/trace').Val> | undefined, limit?: number): boolean {
  if (!elems) return false;
  const end = limit === undefined ? elems.length : Math.min(limit, elems.length);
  for (let index = 0; index < end; index += 1) {
    if ((numericValue(elems[index]) ?? 0) !== 0) return true;
  }
  return false;
}

function hasRef(elems: ReadonlyArray<import('@shared/trace').Val> | undefined): boolean {
  return (elems ?? []).some((value) => value.k === 'ref');
}

function intervalHasData(elems: ReadonlyArray<import('@shared/trace').Val> | undefined, objects: Map<ObjId, Obj>): boolean {
  return (elems ?? []).some((value) => {
    if (value.k !== 'ref') return false;
    const struct = objects.get(value.id);
    if (!struct?.fields) return false;
    return Object.values(struct.fields).some((field) => (numericValue(field) ?? 0) !== 0);
  });
}

function isMeaningful(spec: PanelSpec, step: Step, objects: Map<ObjId, Obj>): boolean {
  const variable = findVar(step, spec.id);
  if (!variable) return false;
  if (variable.val.k === 'prim') return spec.kind === 'vars';
  const obj = objects.get(variable.val.id);
  if (!obj) return false;
  switch (spec.kind) {
    case 'tree':
    case 'list':
      return Object.keys(obj.fields ?? {}).length > 0;
    case 'graphMatrix':
      return (obj.rows ?? []).some((row) => row.some((value) => (numericValue(value) ?? 0) !== 0));
    case 'matrix':
      return (obj.rows ?? []).some((row) => row.some((value) => (numericValue(value) ?? 0) !== 0));
    case 'strings':
      return (obj.rows ?? []).some((row) => row.some((value) => value.k === 'prim' && value.v !== "'\\0'" && value.v !== '\\0'));
    case 'graphEdges':
    case 'hashChaining':
      return hasRef(obj.elems);
    case 'treeArray':
    case 'forest':
      return hasNonZero(obj.elems);
    case 'interval':
      return intervalHasData(obj.elems, objects);
    case 'stackQueue': {
      const pointer = [spec.options.top, spec.options.front, spec.options.rear]
        .filter(Boolean)
        .map((name) => numericValue(findVar(step, name as string)?.val))
        .find((value) => value !== undefined);
      return (pointer ?? -1) >= 0 || hasNonZero(obj.elems);
    }
    case 'array': {
      if (!obj.elems) return false;
      const count = resolveCount(step, spec);
      if (count !== undefined && count <= 0) return false;
      return hasNonZero(obj.elems, count);
    }
    case 'stairs':
    case 'houses': {
      if (!obj.elems) return false;
      const count = resolveCount(step, spec);
      if (count !== undefined && count <= 0) return false;
      return hasNonZero(obj.elems, count);
    }
    default:
      return true;
  }
}

export function findFirstMeaningfulStep(trace: Trace, specs: PanelSpec[]): number {
  const panels = specs.filter((spec) => spec.kind !== 'frames');
  if (panels.length === 0) return 0;
  const objects = new Map<ObjId, Obj>();
  const limit = Math.min(trace.steps.length, MAX_SCAN);
  const primary = panels[0];
  let primaryIndex = -1;
  let anyIndex = -1;

  for (let index = 0; index < limit; index += 1) {
    const step = trace.steps[index];
    for (const obj of step.dirty) objects.set(obj.id, obj);
    for (const id of step.removed) objects.delete(id);
    if (primaryIndex < 0 && isMeaningful(primary, step, objects)) primaryIndex = index;
    if (anyIndex < 0) {
      for (const spec of panels) {
        if (isMeaningful(spec, step, objects)) {
          anyIndex = index;
          break;
        }
      }
    }
    if (primaryIndex >= 0 && anyIndex >= 0) break;
  }

  return primaryIndex >= 0 ? primaryIndex : Math.max(0, anyIndex);
}
