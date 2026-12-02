import type { Obj, ObjId, Step } from '@shared/trace';

function objectSummary(obj: Obj | undefined): string {
  if (!obj) return '对象';
  if (obj.kind === 'node') {
    const value = obj.fields?.val;
    const text = value?.k === 'prim' ? value.v : obj.type;
    return `节点 ${text}`;
  }
  if (obj.kind === 'struct') {
    const first = obj.fields ? Object.entries(obj.fields).find(([, value]) => value.k === 'prim') : undefined;
    return first ? `${obj.type}(${first[0]}=${first[1].k === 'prim' ? first[1].v : '…'})` : obj.type;
  }
  if (obj.kind === 'array' || obj.kind === 'matrix') return obj.type;
  return obj.type;
}

export function VariableStrip({
  step,
  objects,
  compact = false,
}: {
  step: Step;
  objects: ReadonlyMap<ObjId, Obj>;
  compact?: boolean;
}) {
  const frame = step.frames[0];
  const vars = (frame?.vars ?? []).filter((item) => !item.name.startsWith('__') && item.scope !== 'global');
  if (vars.length === 0) return null;

  const pointers = vars
    .filter((item) => item.val.k === 'ref')
    .slice(0, compact ? 3 : 5)
    .map((item) => ({
      name: item.name,
      target: item.val.k === 'ref' ? objectSummary(objects.get(item.val.id)) : '',
    }));
  const values = vars
    .filter((item) => item.val.k === 'prim')
    .slice(0, compact ? 5 : 9)
    .map((item) => ({
      name: item.name,
      value: item.val.k === 'prim' ? item.val.v : '',
    }));

  return (
    <div className={`var-strip${compact ? ' var-strip--compact' : ''}`} title="当前栈帧的变量与指针目标">
      <span className="var-strip__title">
        <span className="dot dot--ok" /> 当前变量
      </span>
      {values.map((item) => (
        <span key={item.name} className="var-chip">
          <b>{item.name}</b>
          <span>=</span>
          <em>{item.value}</em>
        </span>
      ))}
      {pointers.map((item) => (
        <span key={item.name} className="var-chip var-chip--ptr">
          <b>{item.name}</b>
          <span>→</span>
          <em>{item.target}</em>
        </span>
      ))}
      {values.length + pointers.length === 0 && <span className="dim">暂无可显示变量</span>}
    </div>
  );
}
