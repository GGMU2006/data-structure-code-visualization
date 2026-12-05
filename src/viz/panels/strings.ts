import type { Scene } from '@shared/scene';
import { findVar, numericValue } from '../data';
import type { PanelContext } from '../types';

function charOf(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const prim = value as { k?: string; v?: string };
  if (prim.k !== 'prim' || prim.v === undefined) return '';
  const text = prim.v;
  if (text === "'\\0'" || text === '"\\0"' || text === "\\0" || text === '\0') return '\0';
  if (text.startsWith("'") && text.endsWith("'")) {
    const inner = text.slice(1, -1);
    return inner.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
  }
  return text;
}

function rowText(row: ReadonlyArray<unknown> | undefined): string {
  let text = '';
  for (const cell of row ?? []) {
    const ch = charOf(cell);
    if (ch === '\0' || ch === '') break;
    text += ch;
  }
  return text;
}

/**
 * 取逻辑长度：优先用转换元数据记录的伴随绑定 id（同一作用域成对声明），
 * 旧轨迹没有该字段时退回「容器所在栈帧里的同名 _size」，不跨帧按名字猜。
 */
function logicalSizeOf(ctx: PanelContext, baseName: string): number | undefined {
  const { spec, step } = ctx;
  const sizeBindingId = spec.options.sizeBindingId;
  if (sizeBindingId) {
    const byId = step.frames
      .flatMap((frame) => frame.vars)
      .find((variable) => variable.bindingId === sizeBindingId);
    const value = numericValue(byId?.val);
    if (value !== undefined) return value;
  }
  const container = findVar(step, spec.variableName ?? spec.id, spec.bindingId);
  const frame = container ? step.frames.find((item) => item.vars.includes(container)) : undefined;
  const sameFrame = frame?.vars.find((variable) => variable.name === `${baseName}_size`);
  return numericValue(sameFrame?.val);
}

export function buildStringsPanel(ctx: PanelContext): Scene {
  const { spec, step, objects } = ctx;
  const label = spec.label ?? spec.id;
  const variable = findVar(step, spec.variableName ?? spec.id, spec.bindingId);
  if (!variable) return { width: 520, height: 100, nodes: [], edges: [], caption: `${label} · 尚未声明` };
  if (variable.val.k !== 'ref') {
    return {
      width: 520,
      height: 100,
      nodes: [{ id: `${spec.id}-value`, shape: 'chip', x: 20, y: 35, w: 240, h: 28, label: `${label} = ${variable.val.v}`, tone: 'slate' }],
      edges: [],
      caption: label,
    };
  }
  const obj = spec.objectId !== undefined ? ctx.objects.get(spec.objectId) : objects.get(variable.val.id);
  if (!obj?.rows) return { width: 520, height: 100, nodes: [], edges: [], caption: `${label} · 未分配` };
  const logicalSize = logicalSizeOf(ctx, spec.variableName ?? spec.id);
  const all = obj.rows.map(rowText);
  const visible = logicalSize === undefined
    ? (() => { let end = all.length; while (end > 0 && all[end - 1] === '') end -= 1; return all.slice(0, Math.max(end, 0)); })()
    : all.slice(0, Math.max(0, Math.min(logicalSize, all.length)));
  const rowH = 32;
  const entries: Array<{ key: string; label: string }> = [];
  visible.forEach((text, index) => {
    const content = text || '""';
    const chunks = content.length > 48 ? content.match(/.{1,48}/g) ?? [content] : [content];
    chunks.forEach((chunk, part) => {
      entries.push({
        key: `${spec.id}-${index}-${part}`,
        label: chunks.length === 1 ? `[${index}] ${chunk}` : `[${index}.${part}] ${chunk}`,
      });
    });
  });
  const height = Math.max(100, 24 + Math.max(1, entries.length) * rowH);
  const nodes = entries.length === 0
    ? [{ id: `${spec.id}-empty`, shape: 'chip' as const, x: 20, y: 38, w: 180, h: 28, label: '空 vector<string>', tone: 'slate' as const }]
    : entries.map((entry, index) => {
        const shown = entry.label;
        return {
          id: entry.key,
          shape: 'chip' as const,
          x: 20,
          y: 20 + index * rowH,
          w: Math.min(460, Math.max(120, shown.length * 7.2 + 44)),
          h: 26,
          label: shown,
          tone: index === entries.length - 1 ? 'accent' as const : 'default' as const,
        };
      });
  return {
    width: 520,
    height,
    nodes,
    edges: [],
    caption: `${label} · ${visible.length} 个字符串${text_summary(visible)}`,
  };
}

function text_summary(values: string[]): string {
  if (values.length === 0) return '';
  const longest = values.reduce((max, value) => Math.max(max, value.length), 0);
  return ` · 最长 ${longest} 字符`;
}
