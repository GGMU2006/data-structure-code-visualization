/** 自定义代码没有 @panel 时，从轨迹自动推断可视化面板。 */

import type { PanelSpec } from '@shared/scene';
import type { Obj, ObjId, Step, Trace } from '@shared/trace';
import { detectChildFields, detectField } from '@/viz/data';

const MAX_PANELS = 6;

function panelFor(variableName: string, obj: Obj): PanelSpec | null {
  if (obj.kind === 'array' || obj.kind === 'vector') {
    return { id: variableName, kind: 'array', label: variableName, options: {} };
  }
  if (obj.kind === 'matrix') {
    // 自动 vector 矩阵必须保留全零行/列；只有手工 @panel 才使用 trim。
    return { id: variableName, kind: 'matrix', label: variableName, options: obj.type.startsWith('vector') ? {} : { trim: '1' } };
  }
  if (obj.kind === 'struct' || obj.kind === 'node' || obj.kind === 'pyobj' || obj.kind === 'list') {
    const fields = obj.fields ? Object.keys(obj.fields) : [];
    const children = detectChildFields(obj);
    if (fields.includes(children.left) && fields.includes(children.right)) {
      return { id: variableName, kind: 'tree', label: variableName, options: {} };
    }
    if (fields.includes('next') || fields.includes('link')) {
      const field = detectField(obj, ['next', 'link', 'succ'], 'next');
      const options: Record<string, string> = { field };
      if (fields.includes('prev')) options.prev = 'prev';
      return { id: variableName, kind: 'list', label: variableName, options };
    }
  }
  return null;
}

export function inferPanels(trace: Trace): PanelSpec[] {
  const objects = new Map<ObjId, Obj>();
  const seenVariables = new Set<string>();
  const panels: PanelSpec[] = [];
  const panelIds = new Set<string>();
  const variablesInOrder: Array<{ name: string; id: ObjId }> = [];

  const collect = (step: Step) => {
    for (const frame of step.frames) {
      for (const variable of frame.vars) {
        if (seenVariables.has(variable.name)) continue;
        if (variable.val.k !== 'ref') {
          seenVariables.add(variable.name);
          continue;
        }
        seenVariables.add(variable.name);
        variablesInOrder.push({ name: variable.name, id: variable.val.id });
      }
    }
    for (const obj of step.dirty) objects.set(obj.id, obj);
  };

  const steps = trace.steps;
  for (let index = 0; index < steps.length; index += 1) {
    collect(steps[index]);
  }

  for (const variable of variablesInOrder) {
    const obj = objects.get(variable.id);
    if (!obj) continue;
    const panel = panelFor(variable.name, obj);
    if (!panel || panelIds.has(panel.id)) continue;
    panelIds.add(panel.id);
    panels.push(panel);
    if (panels.length >= MAX_PANELS) break;
  }

  return panels;
}
