/** 每步的“变化/访问”信息：驱动单元格高亮（被修改 / 被访问）。 */

import type { Obj, ObjId, Step, Val } from '@shared/trace';

export interface StepChanges {
  /** objId -> 变化单元格集合（一维下标 "i" 或二维 "r,c"） */
  cells: Map<ObjId, Set<string>>;
  /** 结构体/链表/树等对象整体发生变化 */
  changedObjects: Set<ObjId>;
  /** objId -> 本步读访问的单元格 */
  readCells: Map<ObjId, Set<string>>;
  /** objId -> 本步写访问的单元格 */
  writeCells: Map<ObjId, Set<string>>;
}

function valKey(value: Val | undefined): string {
  if (!value) return '-';
  return value.k === 'prim' ? `p:${value.t}:${value.v}` : `r:${value.id}`;
}

function push(map: Map<ObjId, Set<string>>, objId: ObjId, key: string): void {
  const set = map.get(objId) ?? new Set<string>();
  set.add(key);
  map.set(objId, set);
}

function diffObject(prev: Obj | undefined, next: Obj): { cells: Set<string>; changed: boolean } {
  const cells = new Set<string>();
  let changed = false;
  if (!prev || prev.ver !== next.ver) changed = true;
  if (prev?.elems && next.elems) {
    const length = Math.max(prev.elems.length, next.elems.length);
    for (let index = 0; index < length; index += 1) {
      if (valKey(prev.elems[index]) !== valKey(next.elems[index])) cells.add(String(index));
    }
  }
  if (prev?.rows && next.rows) {
    const rows = Math.max(prev.rows.length, next.rows.length);
    for (let row = 0; row < rows; row += 1) {
      const prevRow = prev.rows[row] ?? [];
      const nextRow = next.rows[row] ?? [];
      const cols = Math.max(prevRow.length, nextRow.length);
      for (let col = 0; col < cols; col += 1) {
        if (valKey(prevRow[col]) !== valKey(nextRow[col])) cells.add(`${row},${col}`);
      }
    }
  }
  if (prev?.fields && next.fields) {
    const keys = new Set([...Object.keys(prev.fields), ...Object.keys(next.fields)]);
    for (const key of keys) {
      if (valKey(prev.fields[key]) !== valKey(next.fields[key])) changed = true;
    }
  }
  if (cells.size > 0) changed = true;
  return { cells, changed };
}

/**
 * @param step 当前步
 * @param previous 上一步的对象表
 * @param current 当前步的对象表
 */
export function buildStepChanges(
  step: Step | undefined,
  previous: ReadonlyMap<ObjId, Obj>,
  current: ReadonlyMap<ObjId, Obj>,
): StepChanges {
  const result: StepChanges = {
    cells: new Map(),
    changedObjects: new Set(),
    readCells: new Map(),
    writeCells: new Map(),
  };
  if (!step) return result;

  for (const obj of step.dirty) {
    const diff = diffObject(previous.get(obj.id), obj);
    if (diff.cells.size > 0) {
      const set = result.cells.get(obj.id) ?? new Set<string>();
      for (const key of diff.cells) set.add(key);
      result.cells.set(obj.id, set);
    }
    if (diff.changed) result.changedObjects.add(obj.id);
  }

  for (const touch of step.touches ?? []) {
    const key = touch.at.length >= 2 ? `${touch.at[0]},${touch.at[1]}` : String(touch.at[0] ?? 0);
    if (touch.kind === 'write') {
      push(result.writeCells, touch.objId, key);
      push(result.cells, touch.objId, key);
      result.changedObjects.add(touch.objId);
    } else {
      push(result.readCells, touch.objId, key);
    }
  }

  // 当前表里不存在的对象不再高亮
  for (const id of [...result.cells.keys()]) if (!current.has(id)) result.cells.delete(id);
  return result;
}

export const EMPTY_CHANGES: StepChanges = {
  cells: new Map(),
  changedObjects: new Set(),
  readCells: new Map(),
  writeCells: new Map(),
};
