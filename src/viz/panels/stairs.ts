/** 楼梯面板：把 dp[i] 画成一级级台阶，适合爬楼梯这类“物理世界”题目。 */

import { emptyScene, type Scene } from '@shared/scene';
import { findVar, primitiveText } from '../data';
import type { PanelContext } from '../types';

const PAD = 26;
const STEP_W = 58;
const BASE_Y = 252;
const RISE = 26;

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
  count = Math.min(count, values.length, 12);
  if (count === 0) {
    return { ...emptyScene(420, 140), caption: '爬楼梯 · 等待 n / dp 初始化' };
  }
  const width = Math.max(440, PAD * 2 + count * STEP_W);
  const scene = emptyScene(width, 300);
  scene.nodes = [];
  scene.caption = `爬楼梯 · dp[i] = 走到第 i 阶的方案数（每步 1 或 2 阶）`;

  for (let i = 0; i < count; i += 1) {
    const focused = ctx.focus.cells.get(spec.id)?.has(i) ?? false;
    const changed = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(i)) ?? false;
    const state = focused ? 'focus' : changed ? 'changed' : 'idle';
    const x = PAD + i * STEP_W;
    const y = BASE_Y - (i + 1) * RISE;
    scene.nodes.push({
      id: `stair-${i}`,
      shape: 'cell',
      x,
      y,
      w: STEP_W - 4,
      h: RISE,
      label: primitiveText(values[i]) ?? '·',
      sub: `${i} 阶`,
      state,
      tone: focused ? 'accent' : changed ? 'green' : i === 0 ? 'violet' : 'default',
    });
  }

  // 地面与起点标注：让“台阶”更像物理世界，而不是一排普通格子
  scene.nodes.push({
    id: 'stair-ground',
    shape: 'label',
    x: PAD,
    y: BASE_Y + 22,
    w: 0,
    h: 0,
    label: '第 0 阶（地面）',
    sub: '每次只能迈 1 或 2 阶',
    tone: 'slate',
  });

  return scene;
}
