/** 自定义代码没有 @panel 时，从轨迹自动推断可视化面板。 */

import type { PanelSpec } from '@shared/scene';
import type { Obj, ObjId, Step, Trace } from '@shared/trace';
import { detectChildFields, detectField } from '@/viz/data';

const MAX_PANELS = 6;

function panelFor(variableName: string, obj: Obj, bindingId?: string, stringVector = false): PanelSpec | null {
  const common = { id: variableName, label: variableName, bindingId, variableName };
  if (obj.kind === 'array' || obj.kind === 'vector') {
    return { ...common, kind: 'array', options: {} };
  }
  if (obj.kind === 'matrix') {
    if (stringVector) return { ...common, kind: 'strings', options: {} };
    // 自动 vector 矩阵必须保留全零行/列；只有手工 @panel 才使用 trim。
    return { ...common, kind: 'matrix', options: obj.type.startsWith('vector') ? {} : { trim: '1' } };
  }
  if (obj.kind === 'struct' || obj.kind === 'node' || obj.kind === 'pyobj' || obj.kind === 'list') {
    const fields = obj.fields ? Object.keys(obj.fields) : [];
    const children = detectChildFields(obj);
    if (fields.includes(children.left) && fields.includes(children.right)) {
      return { ...common, kind: 'tree', options: {} };
    }
    if (fields.includes('next') || fields.includes('link')) {
      const field = detectField(obj, ['next', 'link', 'succ'], 'next');
      const options: Record<string, string> = { field };
      if (fields.includes('prev')) options.prev = 'prev';
      return { ...common, kind: 'list', options };
    }
  }
  return null;
}

export function inferPanels(trace: Trace): PanelSpec[] {
  const objects = new Map<ObjId, Obj>();
  const seenBindings = new Set<string>();
  const panels: PanelSpec[] = [];
  const panelIds = new Set<string>();
  const stringVectors = new Set<string>();
  for (const step of trace.steps) {
    for (const frame of step.frames) {
      for (const variable of frame.vars) {
        if (variable.name.endsWith('_size')) stringVectors.add(variable.name.slice(0, -5));
      }
    }
  }
  const variablesInOrder: Array<{ name: string; id: ObjId; bindingId?: string; key: string }> = [];

  const collect = (step: Step) => {
    for (const frame of step.frames) {
      for (const variable of frame.vars) {
        const key = variable.bindingId ?? variable.name;
        if (seenBindings.has(key)) continue;
        seenBindings.add(key);
        if (variable.val.k !== 'ref') continue;
        variablesInOrder.push({ name: variable.name, id: variable.val.id, bindingId: variable.bindingId, key });
      }
    }
    for (const obj of step.dirty) objects.set(obj.id, obj);
  };

  for (const step of trace.steps) collect(step);

  for (const variable of variablesInOrder) {
    const obj = objects.get(variable.id);
    if (!obj) continue;
    const panel = panelFor(variable.name, obj, variable.bindingId, stringVectors.has(variable.name));
    if (!panel) continue;
    const sameName = variablesInOrder.filter((item) => item.name === variable.name).length > 1;
    if (sameName) panel.objectId = variable.id;
    let id = sameName ? `${panel.id}#${variable.bindingId ?? variable.key}` : panel.id;
    if (panelIds.has(id)) id = `${panel.id}#${variable.key}`;
    if (panelIds.has(id)) continue;
    panel.id = id;
    panelIds.add(id);
    panels.push(panel);
    if (panels.length >= MAX_PANELS) break;
  }

  return panels;
}
