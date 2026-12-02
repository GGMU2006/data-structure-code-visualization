/** 打家劫舍的物理分镜：一排房子，房顶金额 + 当前 dp 值 + 偷/不偷候选。 */

import { emptyScene, type Scene } from '@shared/scene';
import { findVar, numericValue, primitiveText } from '../data';
import type { PanelContext } from '../types';

const PAD = 26;
const HOUSE_H = 58;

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
  const count = Math.max(0, Math.min(Number.isFinite(requested) ? requested : obj.elems.length, obj.elems.length));
  if (count <= 0) return { ...emptyScene(420, 140), caption: '街道 · 等待 n / 房屋金额' };

  const iVar = findVar(step, 'i');
  const iValue = iVar?.val.k === 'prim' ? Number(iVar.val.v) : undefined;
  const writeCells = dpObj ? ctx.changes.writeCells.get(dpObj.id) : undefined;
  const writtenDpIndex = writeCells?.size ? Math.max(...[...writeCells].map((value) => Number(value))) : undefined;
  const focusCells = ctx.focus.cells.get(spec.id);
  const focusHouse = focusCells?.size ? Math.min(...[...focusCells]) : undefined;
  const houseIndex = focusHouse ?? (writtenDpIndex !== undefined ? writtenDpIndex - 1 : iValue !== undefined ? iValue - 1 : undefined);

  const houseW = Math.max(44, Math.min(74, Math.floor(820 / Math.max(1, count))));
  const gap = Math.max(8, Math.min(14, Math.floor(140 / Math.max(1, count))));
  const width = Math.max(620, PAD * 2 + count * (houseW + gap) + houseW * 3.5);
  const scene = emptyScene(width, 280);
  scene.nodes = [];
  scene.caption = '打家劫舍 · a[i] 是第 i 间房金额（i 从 0 起）；dp[i] 表示只考虑前 i 间房能偷到的最高金额，dp[i] = max(dp[i-1], dp[i-2]+a[i-1])';

  for (let i = 0; i < count; i += 1) {
    const focused = ctx.focus.cells.get(spec.id)?.has(i) ?? false;
    const changedA = (ctx.changes.cells.get(obj.id) ?? ctx.changes.writeCells.get(obj.id))?.has(String(i)) ?? false;
    const changedDp = dpObj ? (ctx.changes.writeCells.get(dpObj.id)?.has(String(i + 1)) ?? false) : false;
    const changed = changedA || changedDp;
    const selected = i === houseIndex;
    const dpValue = dpObj?.elems?.[i + 1];
    scene.nodes.push({
      id: `house-${i}`,
      shape: 'cell',
      x: PAD + i * (houseW + gap),
      y: 60,
      w: houseW,
      h: HOUSE_H,
      label: primitiveText(obj.elems[i]) ?? '·',
      sub: `#${i} · dp=${dpValue ? primitiveText(dpValue) : '…'}`,
      state: focused || selected ? 'focus' : changed ? 'changed' : 'idle',
      tone: focused || selected ? 'accent' : changed ? 'green' : 'default',
    });
  }

  if (houseIndex !== undefined && houseIndex >= 0 && houseIndex < count && dpObj?.elems) {
    const a = numericValue(obj.elems[houseIndex]) ?? 0;
    const skip = numericValue(dpObj.elems[houseIndex]) ?? 0;
    const take = (houseIndex > 0 ? numericValue(dpObj.elems[houseIndex - 1]) ?? 0 : 0) + a;
    const current = numericValue(dpObj.elems[houseIndex + 1]);
    const compareLine = Number(spec.options.compareLine ?? 0);
    const writeEvent =
      (step.touches ?? []).some(
        (touch) => touch.objId === dpObj.id && touch.kind === 'write' && touch.at.includes(houseIndex + 1),
      ) ||
      (ctx.changes.writeCells.get(dpObj.id)?.has(String(houseIndex + 1)) ?? false);
    const win = current ?? Math.max(skip, take);
    // 比较行上的 write 是 dp[i] = dp[i-1] 的初始化，不是“取较大者”的提交。
    const committed = writeEvent && current !== undefined && current === win && step.line !== compareLine;
    const x = PAD + houseIndex * (houseW + gap);
    const y = 160;
    scene.nodes.push(
      { id: 'candidate-skip', shape: 'chip', x, y, w: houseW * 1.3, h: 34, label: `不偷 ${skip}`, sub: '旧 dp[i-1]', tone: 'violet' },
      { id: 'candidate-take', shape: 'chip', x: x + houseW * 1.45, y, w: houseW * 1.4, h: 34, label: `偷 ${take}`, sub: 'dp[i-2]+a[i-1]', tone: 'amber' },
      {
        id: 'candidate-win',
        shape: 'chip',
        x: x + houseW * 3,
        y,
        w: houseW * 1.3,
        h: 34,
        label: committed ? `dp=${win}` : `当前 dp=${win}`,
        sub: committed ? '本次已写入 max' : '尚未提交',
        tone: committed ? 'green' : 'slate',
      },
    );
  }

  scene.nodes.push({
    id: 'house-street',
    shape: 'label',
    x: PAD,
    y: 238,
    w: 0,
    h: 0,
    label: '一条街 · 相邻两间不能同时偷',
    sub: '当前房号高亮；同时给出“不偷/偷”两个候选与最终 dp 写入值',
    tone: 'slate',
  });
  return scene;
}
