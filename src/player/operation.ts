import type { Obj, ObjId, Step, Val } from '@shared/trace';

const KIND_LABEL: Record<string, string> = {
  compare: '比较',
  swap: '交换',
  write: '写入',
  visit: '访问',
  select: '选中',
  prune: '剪枝',
  answer: '答案',
};

function currentVars(step: Step) {
  return step.frames[0]?.vars ?? [];
}

function varValue(step: Step, name: string): Val | undefined {
  return currentVars(step)
    .slice()
    .reverse()
    .find((item) => item.name === name)?.val;
}

function resolveIndex(step: Step, raw: string): number | undefined {
  const text = raw.trim();
  if (/^-?\d+$/.test(text)) return Number(text);
  const arithmetic = /^([A-Za-z_]\w*)\s*([+-])\s*(\d+)$/.exec(text);
  if (arithmetic) {
    const val = varValue(step, arithmetic[1]);
    if (val?.k !== 'prim') return undefined;
    const base = Number(val.v);
    if (!Number.isFinite(base)) return undefined;
    return arithmetic[2] === '+' ? base + Number(arithmetic[3]) : base - Number(arithmetic[3]);
  }
  const val = varValue(step, text);
  if (val?.k !== 'prim') return undefined;
  const index = Number(val.v);
  return Number.isFinite(index) ? index : undefined;
}

function objectSummary(objects: ReadonlyMap<ObjId, Obj>, val: Val): string {
  if (val.k === 'prim') return val.v;
  const obj = objects.get(val.id);
  if (!obj) return '对象';
  if (obj.kind === 'node') {
    const value = obj.fields?.val;
    return value?.k === 'prim' ? `节点 ${value.v}` : '节点';
  }
  return obj.type;
}

/** 把 A[i] / dp[i][j] / 普通变量解析成“名字=值”。 */
function describeToken(step: Step, objects: ReadonlyMap<ObjId, Obj>, token: string): string | undefined {
  const cell = /^([A-Za-z_]\w*)\[([^\]]+)\](?:\[([^\]]+)\])?$/.exec(token.trim());
  if (cell) {
    const [, name, first, second] = cell;
    const val = varValue(step, name);
    if (val?.k !== 'ref') return undefined;
    const obj = objects.get(val.id);
    if (!obj) return undefined;
    const row = resolveIndex(step, first);
    if (row === undefined) return undefined;
    if (second !== undefined) {
      const col = resolveIndex(step, second);
      if (col === undefined || !obj.rows?.[row]?.[col]) return undefined;
      const value = obj.rows[row][col];
      return `${token}=${objectSummary(objects, value)}`;
    }
    if (!obj.elems?.[row]) return undefined;
    return `${token}=${objectSummary(objects, obj.elems[row])}`;
  }

  const val = varValue(step, token);
  if (!val) return undefined;
  return `${token}=${objectSummary(objects, val)}`;
}

export interface OperationDescription {
  kind: string;
  text: string;
}

/** 生成“当前操作”一句话：比较/交换/写入/访问 + 实际值。 */
export function describeOperation(
  step: Step,
  objects: ReadonlyMap<ObjId, Obj>,
): OperationDescription | undefined {
  const kind = step.explain?.kind;
  if (!kind) return undefined;
  const label = KIND_LABEL[kind] ?? kind;
  const focus = (step.explain?.focus ?? []).slice(0, 3);
  const details = focus.map((token) => describeToken(step, objects, token)).filter(Boolean) as string[];
  if (details.length === 0) return undefined;
  return {
    kind,
    text: kind === 'answer' ? `${label}：${details.join('，')}` : `${label} ${details.join(' 与 ')}`,
  };
}
