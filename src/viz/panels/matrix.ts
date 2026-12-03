/** 二维矩阵 / DP 表 / 棋盘面板。 */

import type { Scene, SceneNode } from '@shared/scene';
import { findVar, formatValue, primitiveText } from '../data';
import type { PanelContext } from '../types';
import { pendingScene } from './shared';

const PAD = 22;
const ROW_HEAD = 26;
const COL_HEAD = 22;

/** rows/cols 选项：支持数字、变量名或 `变量±数字`（如 rows=n）。 */
function resolveDim(step: PanelContext['step'], raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const text = raw.trim();
  const numeric = Number(text);
  if (Number.isFinite(numeric)) return Math.floor(numeric);
  const arithmetic = /^([A-Za-z_]\w*)\s*([+-])\s*(\d+)$/.exec(text);
  const readVariable = (name: string): number | undefined => {
    const variable = step.frames
      .slice()
      .reverse()
      .flatMap((frame) => frame.vars)
      .find((item) => item.name === name);
    return variable && variable.val.k === 'prim' ? Number(variable.val.v) : undefined;
  };
  if (arithmetic) {
    const base = readVariable(arithmetic[1]);
    if (base === undefined || !Number.isFinite(base)) return undefined;
    return arithmetic[2] === '+' ? base + Number(arithmetic[3]) : base - Number(arithmetic[3]);
  }
  const value = readVariable(text);
  return Number.isFinite(value) ? value : undefined;
}

export function buildMatrixPanel(ctx: PanelContext): Scene {
  const { spec, step } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.variableName ?? spec.id, spec.bindingId);

  if (!variable) {
    return pendingScene(label, `${label} · 尚未声明`, 320, 90);
  }
  if (variable.val.k === 'prim') {
    return {
      width: 240,
      height: 64,
      nodes: [
        {
          id: `${spec.id}-scalar`,
          shape: 'chip',
          x: PAD,
          y: 18,
          w: 160,
          h: 28,
          label: `${spec.id} = ${variable.val.v}`,
          tone: 'accent',
        },
      ],
      edges: [],
      caption: label,
    };
  }

  const obj = spec.objectId !== undefined ? ctx.objects.get(spec.objectId) : ctx.objects.get(variable.val.id);
  if (!obj?.rows) {
    return pendingScene(label, `${label} · 尚未分配`, 320, 90);
  }
  if (obj.rows.length === 0) {
    return pendingScene(label, `${label} · 0 行`, 320, 90);
  }

  let rows = obj.rows;
  const autoVector = obj.type.startsWith('vector');
  if (spec.options.rows || spec.options.cols) {
    const rowLimit = resolveDim(step, spec.options.rows);
    const colLimit = resolveDim(step, spec.options.cols);
    if (rowLimit !== undefined && rowLimit > 0) rows = rows.slice(0, rowLimit);
    if (colLimit !== undefined && colLimit > 0) rows = rows.map((row) => row.slice(0, colLimit));
  }
  if (!autoVector && spec.options.trim === '1') {
    let maxRow = 0;
    let maxCol = 0;
    rows.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        if (primitiveText(value) !== '0') {
          maxRow = Math.max(maxRow, rowIndex);
          maxCol = Math.max(maxCol, colIndex);
        }
      });
    });
    rows = rows.slice(0, Math.max(2, maxRow + 1)).map((row) => row.slice(0, Math.max(2, maxCol + 1)));
  }
  const rowCount = rows.length;
  const colCount = Math.max(...rows.map((row) => row.length));
  const cellW = Math.max(24, Math.min(46, Math.floor(680 / Math.max(1, colCount + 1))));
  const cellH = Math.max(22, Math.min(34, Math.floor(420 / Math.max(1, rowCount + 1))));
  const focusedCells = ctx.focus.matrixCells.get(spec.id);

  const width = PAD * 2 + ROW_HEAD + colCount * cellW;
  const height = PAD * 2 + COL_HEAD + rowCount * cellH;
  const lengths = rows.map((row) => row.length);
  const ragged = new Set(lengths).size > 1;
  const caption = ragged
    ? `${label} · ${rowCount} 行 · 长度 [${lengths.join(',')}]`
    : `${label} · ${rowCount}×${colCount}`;
  const scene: Scene = { width: Math.max(width, 220), height: Math.max(height, 120), nodes: [], edges: [], caption };

  for (let col = 0; col < colCount; col += 1) {
    scene.nodes.push({
      id: `${spec.id}-col-${col}`,
      shape: 'label',
      x: PAD + ROW_HEAD + col * cellW,
      y: PAD,
      w: cellW,
      h: COL_HEAD,
      label: String(col),
      tone: 'slate',
    });
  }

  for (let row = 0; row < rowCount; row += 1) {
    scene.nodes.push({
      id: `${spec.id}-row-${row}`,
      shape: 'label',
      x: PAD,
      y: PAD + COL_HEAD + row * cellH + cellH / 2 - 7,
      w: ROW_HEAD,
      h: 14,
      label: String(row),
      tone: 'slate',
    });
    for (let col = 0; col < colCount; col += 1) {
      const value = rows[row]?.[col];
      const key = `${row},${col}`;
      const focused = focusedCells?.has(key) ?? false;
      const changed = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(key) ?? false;
      const read = ctx.changes.readCells.get(obj.id)?.has(key) ?? false;
      const state: SceneNode['state'] = focused ? 'focus' : changed ? 'changed' : read ? 'active' : undefined;
      const text = formatValue(value);
      scene.nodes.push({
        id: `${spec.id}-${row}-${col}`,
        shape: 'cell',
        x: PAD + ROW_HEAD + col * cellW,
        y: PAD + COL_HEAD + row * cellH,
        w: cellW,
        h: cellH,
        label: text.length > 5 ? `${text.slice(0, 4)}…` : text,
        state,
        tone: primitiveText(value) === '0' ? 'slate' : 'default',
      });
    }
  }

  return scene;
}
