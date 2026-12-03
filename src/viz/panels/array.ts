/** 一维数组 / 字符串 / 排序柱状条面板。 */

import { emptyScene, type Scene } from '@shared/scene';
import { findVar, formatValue, primitiveText } from '../data';
import type { PanelContext } from '../types';
import { pendingScene } from './shared';

function findVarPrim(step: PanelContext['step'], name: string): string | undefined {
  const variable = findVar(step, name);
  return variable && variable.val.k === 'prim' ? variable.val.v : undefined;
}

/** count 支持数字、变量名或 `变量±数字`（如 count=n+1） */
function resolveCount(step: PanelContext['step'], raw: string): number | undefined {
  const text = raw.trim();
  const numeric = Number(text);
  if (Number.isFinite(numeric)) return numeric;
  const arithmetic = /^([A-Za-z_]\w*)\s*([+-])\s*(\d+)$/.exec(text);
  if (arithmetic) {
    const base = Number(findVarPrim(step, arithmetic[1]));
    if (!Number.isFinite(base)) return undefined;
    return arithmetic[2] === '+' ? base + Number(arithmetic[3]) : base - Number(arithmetic[3]);
  }
  const value = Number(findVarPrim(step, text));
  return Number.isFinite(value) ? value : undefined;
}

const PAD = 18;
const CELL_W = 54;
const CELL_H = 40;
const GAP = 8;
const BAR_TOP = 20;
const BAR_BOTTOM = 190;

function numericOf(text: string | undefined): number {
  const value = Number(text);
  return Number.isFinite(value) ? value : 0;
}

export function buildArrayPanel(ctx: PanelContext): Scene {
  const { spec, step } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.variableName ?? spec.id, spec.bindingId);

  if (!variable) {
    return {
      ...emptyScene(320, 96),
      caption: `${label} · 尚未声明`,
    };
  }

  if (variable.val.k === 'prim') {
    const scene = emptyScene(220, 60);
    scene.nodes = [];
    scene.nodes.push({
      id: `${spec.id}-scalar`,
      shape: 'chip',
      x: PAD,
      y: 16,
      w: 150,
      h: 28,
      label: `${spec.id} = ${variable.val.v}`,
      tone: 'accent',
    });
    scene.caption = label;
    return scene;
  }

  const obj = spec.objectId !== undefined ? ctx.objects.get(spec.objectId) : ctx.objects.get(variable.val.id);
  if (!obj?.elems) {
    return { ...emptyScene(320, 96), caption: `${label} · 尚未分配` };
  }

  const values = obj.elems;
  const optionCount = spec.options.count;
  let count = values.length;
  if (optionCount) {
    const resolved = resolveCount(step, optionCount);
    if (resolved === undefined || resolved <= 0) {
      return pendingScene(label, `${spec.id} · 等待 ${optionCount} 初始化`, 320, 100);
    }
    count = Math.min(Math.floor(resolved), values.length);
  }
  const MAX_RENDER = 48;
  const cropped = count > MAX_RENDER;
  const renderCount = cropped ? MAX_RENDER : count;
  const shown = values.slice(0, renderCount);
  const bars = spec.options.bars === '1';
  const cellW = renderCount > 26 ? Math.max(22, Math.floor(620 / renderCount)) : bars ? 34 : CELL_W;
  const gap = renderCount > 26 ? 4 : GAP;
  const width = PAD * 2 + renderCount * (cellW + gap) - gap;
  const height = bars ? 250 : CELL_H + 70;
  const scene: Scene = {
    width: Math.max(width, 240),
    height,
    nodes: [],
    edges: [],
    caption: `${label} · ${count} 个元素${cropped ? `（显示前 ${renderCount} 个）` : ''}`,
  };

  const maxValue = bars ? Math.max(1, ...shown.map((value) => numericOf(primitiveText(value)))) : 0;

  shown.forEach((value, index) => {
    const text = formatValue(value);
    const focused = ctx.focus.cells.get(spec.id)?.has(index) ?? false;
    const changed = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(index)) ?? false;
    const read = ctx.changes.readCells.get(obj.id)?.has(String(index)) ?? false;
    const state = focused
      ? step.explain?.kind === 'compare'
        ? 'compare'
        : 'focus'
      : changed
        ? 'changed'
        : read
          ? 'active'
          : undefined;
    const x = PAD + index * (cellW + gap);
    if (bars) {
      const barHeight = Math.max(18, (numericOf(text) / maxValue) * (BAR_BOTTOM - BAR_TOP - 24));
      scene.nodes.push({
        id: `${spec.id}-${index}`,
        shape: 'bar',
        x,
        y: BAR_BOTTOM - barHeight,
        w: cellW,
        h: barHeight,
        label: text,
        sub: String(index),
        state,
        tone: state ? 'accent' : 'default',
      });
      return;
    }
    scene.nodes.push({
      id: `${spec.id}-${index}`,
      shape: 'cell',
      x,
      y: 30,
      w: cellW,
      h: CELL_H,
      label: clipText(text, Math.max(4, Math.floor(cellW / 8))),
      sub: String(index),
      state,
      tone: 'default',
    });
  });

  return scene;
}

/** 简易文本裁剪，避免 SVG 中文字溢出单元格。 */
export function clipText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
}
