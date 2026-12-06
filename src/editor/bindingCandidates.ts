/**
 * 手动结构绑定的候选变量（S2-03）。
 *
 * 编辑器里除了“面板自动识别”的图/树，还需要能手动选择：
 * 变量、图的表示法/节点数/方向/权重字段、树的左右字段。
 * 这里只做“当前步有哪些可绑定对象”的提取，保持纯函数便于测试。
 */
import type { Obj, ObjId, Step } from '@shared/trace';

export interface BindingCandidate {
  name: string;
  /** FrameVar.bindingId：保存配置时一起写入，重跑按身份重绑 */
  bindingId?: string;
  /** 对象 id：没有 bindingId 的旧轨迹用它兜底区分同名候选 */
  objId: number;
  /** 对象种类，用于给用户提示“这个变量像矩阵/像结构体数组” */
  objKind: string;
  type: string;
}

/** 与图/树绑定相关、值得作为候选的对象种类。 */
const BINDABLE: ReadonlySet<string> = new Set(['matrix', 'array', 'vector', 'struct', 'node', 'heapobj', 'pyobj']);

/**
 * 候选的唯一 key：`变量名#bindingId`。
 * 同名变量跨调用帧时只有 bindingId 能区分，表单的 option value 必须用它，
 * 否则选 walk 帧的 root 会被当成 main 帧的 root（S2-03 复核 P2）。
 * 旧轨迹可能没有 bindingId：退回 `#obj:<对象 id>`，避免两个同名无身份候选撞 key 被去重。
 */
export function candidateKey(item: Pick<BindingCandidate, 'name' | 'bindingId' | 'objId'>): string {
  return `${item.name}#${item.bindingId ?? `obj:${item.objId}`}`;
}

export function findCandidate(candidates: BindingCandidate[], key: string): BindingCandidate | undefined {
  return candidates.find((item) => candidateKey(item) === key);
}

export function bindingCandidates(step: Step | null, objects: ReadonlyMap<ObjId, Obj>): BindingCandidate[] {
  if (!step) return [];
  const seen = new Set<string>();
  const result: BindingCandidate[] = [];
  for (const frame of step.frames) {
    for (const variable of frame.vars) {
      if (variable.val.k !== 'ref') continue;
      const obj = objects.get(variable.val.id);
      if (!obj || !obj.alive || !BINDABLE.has(obj.kind)) continue;
      const candidate: BindingCandidate = {
        name: variable.name,
        bindingId: variable.bindingId,
        objId: variable.val.id,
        objKind: obj.kind,
        type: obj.type,
      };
      const key = candidateKey(candidate);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(candidate);
    }
  }
  return result;
}

/**
 * 旧配置可能只存了变量名、没有 bindingId：候选里同名唯一时按名字回退匹配，
 * 同名多个时返回空串（交给调用方回落），避免静默选中第一个同名候选。
 */
export function initialCandidateKey(
  candidates: BindingCandidate[],
  saved: { variable: string; variableBindingId?: string } | null,
): string {
  if (!saved) return candidates.length === 1 ? candidateKey(candidates[0]) : '';
  if (saved.variableBindingId) {
    const exact = candidates.find((item) => item.name === saved.variable && item.bindingId === saved.variableBindingId);
    if (exact) return candidateKey(exact);
  }
  const sameName = candidates.filter((item) => item.name === saved.variable);
  return sameName.length === 1 ? candidateKey(sameName[0]) : '';
}
