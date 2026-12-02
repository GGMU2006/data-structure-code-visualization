/** 楼梯面板：把 dp[i] 画成一级级台阶，适合爬楼梯这类“物理世界”题目。 */

import { emptyScene, type Scene } from '@shared/scene';
import { findVar, primitiveText } from '../data';
import type { PanelContext } from '../types';

const PAD = 26;
const MAX_VISIBLE = 60;

export function buildStairsPanel(ctx: PanelContext): Scene {
  const { spec, step } = ctx;
  const variable = step.frames
    .slice()
    .reverse()
    .flatMap((frame) => frame.vars)
    .find((item) => item.name === spec.id);

  if (!variable || variable.val.k !== 'ref') {
    return { ...emptyScene(420, 140), caption: `${spec.label ?? spec.id} · 等待 dp 初始化` };
  }
  const obj = ctx.objects.get(variable.val.id);
  if (!obj?.elems) {
    return { ...emptyScene(420, 140), caption: `${spec.label ?? spec.id} · 等待 dp 初始化` };
  }

  const values = obj.elems;
  const rawCount = spec.options.count?.trim();
  let count = values.length;
  if (rawCount) {
    const variableCount = findVar(step, rawCount);
    count = variableCount?.val.k === 'prim' ? Number(variableCount.val.v) : 0;
    if (!Number.isFinite(count)) count = 0;
  }
  count = Math.max(0, Math.min(count, values.length));
  if (count === 0) {
    return { ...emptyScene(420, 140), caption: '爬楼梯 · 等待 n / dp 初始化' };
  }

  const iVar = findVar(step, 'i');
  const current = iVar?.val.k === 'prim' ? Number(iVar.val.v) : undefined;
  const windowed = count > MAX_VISIBLE;
  const start = windowed
    ? Math.max(0, Math.min(count - MAX_VISIBLE, (Number.isFinite(current) ? Number(current) : count) - Math.floor(MAX_VISIBLE / 2)))
    : 0;
  const end = Math.min(count, start + MAX_VISIBLE);
  const visible = end - start;
  const stepW = Math.max(26, Math.min(58, Math.floor(760 / Math.max(1, visible))));
  const rise = Math.max(8, Math.min(26, Math.floor(230 / Math.max(1, visible))));
  const baseY = 34 + visible * rise;
  const width = Math.max(440, PAD * 2 + visible * stepW);
  const scene = emptyScene(width, baseY + 58);
  scene.nodes = [];
  scene.caption = windowed
    ? `爬楼梯 · 窗口 ${start}..${end - 1} / 共 ${count} 级（dp[i] 为方案数）`
    : `爬楼梯 · dp[i] = 走到第 i 阶的方案数（每步 1 或 2 阶）`;

  for (let i = start; i < end; i += 1) {
    const focused = ctx.focus.cells.get(spec.id)?.has(i) ?? false;
    const changed = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(i)) ?? false;
    const state = focused ? 'focus' : changed ? 'changed' : 'idle';
    const x = PAD + (i - start) * stepW;
    const y = baseY - (i - start + 1) * rise;
    scene.nodes.push({
      id: `stair-${i}`,
      shape: 'cell',
      x,
      y,
      w: stepW - 3,
      h: rise,
      label: primitiveText(values[i]) ?? '·',
      sub: `${i} 阶`,
      state,
      tone: focused ? 'accent' : changed ? 'green' : i === 0 ? 'violet' : 'default',
    });
  }

  scene.nodes.push({
    id: 'stair-ground',
    shape: 'label',
    x: PAD,
    y: baseY + 14,
    w: 0,
    h: 0,
    label: start === 0 ? '第 0 阶（地面）' : `第 ${start} 阶`,
    sub: windowed ? `仅滚动显示 ${start}..${end - 1}，答案仍在最终窗口` : '每次只能迈 1 或 2 阶',
    tone: 'slate',
  });

  return scene;
}
