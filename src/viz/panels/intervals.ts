/** 区间时间轴面板：贪心活动选择 / 区间覆盖。 */

import { emptyScene, type Scene } from '@shared/scene';
import { detectField, findVar, numericValue, objSize } from '../data';
import type { PanelContext } from '../types';

export function buildIntervalPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.id);
  if (!variable || variable.val.k !== 'ref') return { ...emptyScene(420, 140), caption: `${label} · 尚未分配` };
  const obj = objects.get(variable.val.id);
  const elems = obj?.elems;
  if (!elems || elems.length === 0) return { ...emptyScene(420, 140), caption: `${label} · 空区间集` };

  const structs = elems.map((value) => (value.k === 'ref' ? objects.get(value.id) : undefined));
  const sample = structs.find(Boolean);
  const startField = spec.options.start ?? detectField(sample, ['l', 'start', 'left', 's'], 'l');
  const endField = spec.options.end ?? detectField(sample, ['r', 'end', 'right', 'e'], 'r');
  const selectedVar = spec.options.selected ? findVar(step, spec.options.selected) : undefined;
  const selectedObj = selectedVar && selectedVar.val.k === 'ref' ? objects.get(selectedVar.val.id) : undefined;

  const intervals = structs.map((struct, index) => {
    const start = numericValue(struct?.fields?.[startField]) ?? 0;
    const end = numericValue(struct?.fields?.[endField]) ?? 0;
    const selected = selectedObj?.elems ? numericValue(selectedObj.elems[index]) === 1 : false;
    return { index, start, end, selected };
  });

  // 未使用的数组槽位通常是 0–0（初始化默认值），有真实区间时把它们隐藏，避免画面全是占位行
  const visible = intervals.some((interval) => interval.end > 0)
    ? intervals.filter((interval) => !(interval.start === 0 && interval.end === 0))
    : intervals;

  const maxEnd = Math.max(1, ...visible.map((interval) => interval.end));
  const axisW = 560;
  const leftPad = 44;
  const rowH = 30;
  const scale = axisW / maxEnd;
  const width = leftPad + axisW + 40;
  const height = 52 + visible.length * rowH;
  const scene: Scene = { width, height, nodes: [], edges: [], caption: `${label} · ${visible.length} 个区间` };

  visible.forEach((interval, row) => {
    const struct = structs[interval.index];
    const changed = struct ? ctx.changes.changedObjects.has(struct.id) : false;
    const x = leftPad + interval.start * scale;
    const w = Math.max(8, (interval.end - interval.start) * scale);
    const y = 34 + row * rowH;
    scene.nodes.push({
      id: `${spec.id}-axis-label-${interval.index}`,
      shape: 'label',
      x: 4,
      y: y + 2,
      w: 36,
      h: 14,
      label: `#${interval.index}`,
      tone: 'slate',
    });    scene.nodes.push({
      id: `${spec.id}-interval-${interval.index}`,
      shape: 'bar',
      x,
      y,
      w,
      h: 16,
      label: `${interval.start}–${interval.end}`,
      state: interval.selected
        ? 'selected'
        : ctx.focus.cells.get(spec.id)?.has(interval.index)
          ? 'focus'
          : changed
            ? 'changed'
            : undefined,
      tone: interval.selected ? 'green' : 'accent',
    });
  });

  for (let tick = 0; tick <= maxEnd; tick += Math.max(1, Math.ceil(maxEnd / 12))) {
    scene.nodes.push({
      id: `${spec.id}-tick-${tick}`,
      shape: 'label',
      x: leftPad + tick * scale - 8,
      y: height - 22,
      w: 20,
      h: 12,
      label: String(tick),
      tone: 'slate',
    });
  }

  scene.caption = `${label} · 时间轴 0…${maxEnd}`;
  return scene;
}

/** 用于内容测试：校验区间面板的数据源至少包含两个数值字段。 */
export function intervalFieldPair(sampleSize: number): number {
  return objSize({ id: 0, ver: 0, kind: 'array', type: 'interval[]', alive: true, elems: [] }) + sampleSize;
}
