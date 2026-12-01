/** 解析 explain.focus 里的变量名与单元格路径，用于高亮。 */

import type { Step } from '@shared/trace';
import { findVar, numericValue } from './data';

export interface FocusInfo {
  vars: Set<string>;
  /** panelId -> 一维下标集合 */
  cells: Map<string, Set<number>>;
  /** panelId -> "r,c" 集合 */
  matrixCells: Map<string, Set<string>>;
}

const CELL_RE = /^([A-Za-z_]\w*)\[([^\]]+)\](?:\[([^\]]+)\])?$/;

function resolveIndex(step: Step, token: string | undefined): number | undefined {
  if (!token) return undefined;
  const trimmed = token.trim();
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
  const arithmetic = /^([A-Za-z_]\w*)\s*([+-])\s*(\d+)$/.exec(trimmed);
  if (arithmetic) {
    const base = numericValue(findVar(step, arithmetic[1])?.val);
    if (base === undefined) return undefined;
    const delta = Number(arithmetic[3]);
    return arithmetic[2] === '+' ? base + delta : base - delta;
  }
  const variable = findVar(step, trimmed);
  return numericValue(variable?.val);
}

export function buildFocus(step: Step): FocusInfo {
  const vars = new Set<string>();
  const cells = new Map<string, Set<number>>();
  const matrixCells = new Map<string, Set<string>>();
  for (const raw of step.explain?.focus ?? []) {
    const text = raw.trim();
    if (!text) continue;
    const match = CELL_RE.exec(text);
    if (!match) {
      vars.add(text);
      continue;
    }
    const [, panelId, first, second] = match;
    const row = resolveIndex(step, first);
    const col = second === undefined ? undefined : resolveIndex(step, second);
    if (second === undefined) {
      if (row === undefined) continue;
      const set = cells.get(panelId) ?? new Set<number>();
      set.add(row);
      cells.set(panelId, set);
    } else {
      if (row === undefined || col === undefined) continue;
      const set = matrixCells.get(panelId) ?? new Set<string>();
      set.add(`${row},${col}`);
      matrixCells.set(panelId, set);
    }
  }
  return { vars, cells, matrixCells };
}
