/** 打家劫舍的物理分镜：一排房子，房顶金额 + 当前 dp 值。 */

import { emptyScene, type Scene } from '@shared/scene';
import { findVar, primitiveText } from '../data';
import type { PanelContext } from '../types';

const PAD = 26;
const HOUSE_W = 74;
const HOUSE_H = 58;
const GAP = 14;

export function buildHousesPanel(ctx: PanelContext): Scene {
  const { spec, step } = ctx;
  const variable = step.frames
    .slice()
    .reverse()
    .flatMap((frame) => frame.vars)
    .find((item) => item.name === spec.id);
  if (!variable || variable.val.k !== 'ref') {
    return { ...emptyScene(420, 140), caption: '街道 · 等待房屋金额' };
  }
  const obj = ctx.objects.get(variable.val.id);
  if (!obj?.elems) return { ...emptyScene(420, 140), caption: '街道 · 等待房屋金额' };

  const dpVar = step.frames
    .slice()
    .reverse()
    .flatMap((frame) => frame.vars)
    .find((item) => item.name === 'dp');
  const dpObj = dpVar?.val.k === 'ref' ? ctx.objects.get(dpVar.val.id) : undefined;
  const rawCount = spec.options.count?.trim();
  const countVar = rawCount ? findVar(step, rawCount) : undefined;
  const requested = rawCount ? Number(countVar?.val.k === 'prim' ? countVar.val.v : 0) : obj.elems.length;
  const count = Math.min(Number.isFinite(requested) ? requested : obj.elems.length, obj.elems.length, 12);
  if (count <= 0) return { ...emptyScene(420, 140), caption: '街道 · 等待 n / 房屋金额' };

  const scene = emptyScene(Math.max(520, PAD * 2 + count * (HOUSE_W + GAP)), 260);
  scene.nodes = [];
  scene.caption = '打家劫舍 · 每间房金额 a[i]；dp[i] 表示只考虑前 i 间房能偷到的最高金额';
  for (let i = 0; i < count; i += 1) {
    const focused = ctx.focus.cells.get(spec.id)?.has(i) ?? false;
    const changed = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(i)) ?? false;
    const dpValue = dpObj?.elems?.[i + 1];
    scene.nodes.push({
      id: `house-${i}`,
      shape: 'cell',
      x: PAD + i * (HOUSE_W + GAP),
      y: 80,
      w: HOUSE_W,
      h: HOUSE_H,
      label: primitiveText(obj.elems[i]) ?? '·',
      sub: `第 ${i} 间${dpValue ? ` · dp=${primitiveText(dpValue)}` : ''}`,
      state: focused ? 'focus' : changed ? 'changed' : 'idle',
      tone: focused ? 'accent' : changed ? 'green' : 'default',
    });
  }
  scene.nodes.push({
    id: 'house-street',
    shape: 'label',
    x: PAD,
    y: 180,
    w: 0,
    h: 0,
    label: '一条街 · 相邻两间不能同时偷',
    sub: '选 dp[i-1]（不偷这间）或 dp[i-2]+a[i]（偷这间）',
    tone: 'slate',
  });
  return scene;
}
