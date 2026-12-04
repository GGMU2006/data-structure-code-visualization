import type { NativeSnapshot, NativeValue } from './gdb';
import type { FrameVar, Obj, ObjId, Step, Trace, Val } from '@shared/trace';

function prim(value: string, type = 'string'): Val {
  return { k: 'prim', t: type, v: value };
}

function prettyChildren(value: NativeValue['value']): Array<{ name: string; value: NativeValue['value'] }> {
  return value.children ?? [];
}

function isVector(value: NativeValue['value']): boolean {
  return value.kind === 'pretty' && value.type.includes('std::vector');
}

function isMap(value: NativeValue['value']): boolean {
  return value.kind === 'pretty' && (value.type.includes('std::map') || value.type.includes('std::unordered_map'));
}

interface NativeObjectState {
  obj: Obj;
  version: number;
}

function objectSignature(obj: Obj): string {
  const { ver: _ver, ...rest } = obj;
  return JSON.stringify(rest);
}

/** G0 最小适配：原生快照 -> 现有 Trace/Player 契约；未知类型保留可读摘要。 */
export function traceFromNativeSnapshots(
  snapshots: NativeSnapshot[],
  output: string,
  file = 'main.cpp',
  completed = true,
): Trace {
  const objects = new Map<string, NativeObjectState>();
  const pointerObjects = new Map<string, Obj>();
  const pointerIds = new Map<string, ObjId>();
  const pointerSignatures = new Map<string, string>();
  const bindingIds = new Map<string, string>();
  let objectSeq = 0;
  let bindingSeq = 0;

  function bindingOf(name: string): string {
    let id = bindingIds.get(name);
    if (!id) {
      bindingSeq += 1;
      id = `native-b${bindingSeq}`;
      bindingIds.set(name, id);
    }
    return id;
  }

  function buildPointerNode(value: NativeValue['value'], created: Set<ObjId>, reachable: Set<string>): ObjId | undefined {
    const address = value.address;
    if (!address || address === '0') return undefined;
    reachable.add(address);
    const existing = pointerIds.get(address);
    const id = existing ?? ++objectSeq;
    const fields: Record<string, Val> = {};
    let truncated = value.truncatedChildren === true;
    for (const child of value.children ?? []) {
      if (child.value.kind === 'pointer') {
        const childId = buildPointerNode(child.value, created, reachable);
        if (child.value.truncatedChildren) truncated = true;
        fields[child.name] = childId === undefined
          ? prim('nullptr', child.value.type)
          : { k: 'ref', id: childId };
      } else {
        if (child.value.kind === 'truncated') truncated = true;
        fields[child.name] = prim(child.value.value ?? child.value.display ?? '?', child.value.type);
      }
    }
    const obj: Obj = {
      id,
      ver: 1,
      kind: 'struct',
      type: value.type.replace(/\s*\*$/, ''),
      fields,
      alive: true,
      ...(truncated ? { tag: 'truncated' } : {}),
    };
    pointerIds.set(address, id);
    pointerObjects.set(address, obj);
    const signature = objectSignature(obj);
    if (pointerSignatures.get(address) !== signature) {
      pointerSignatures.set(address, signature);
      created.add(id);
    }
    return id;
  }

  function objectFor(name: string, value: NativeValue['value']): ObjId {
    const existing = objects.get(name);
    if (existing) {
      existing.version += 1;
      existing.obj = buildObject(existing.obj.id, name, value);
      return existing.obj.id;
    }
    objectSeq += 1;
    const obj = buildObject(objectSeq, name, value);
    objects.set(name, { obj, version: 1 });
    return obj.id;
  }

  function buildObject(id: number, name: string, value: NativeValue['value']): Obj {
    const type = value.type;
    if (value.kind === 'unavailable') {
      return {
        id,
        ver: objects.get(name)?.version ?? 1,
        kind: 'scalar',
        type,
        elems: [prim('<unavailable>', type)],
        alive: true,
        tag: 'unavailable',
      };
    }
    if (value.kind === 'truncated') {
      return {
        id,
        ver: objects.get(name)?.version ?? 1,
        kind: 'scalar',
        type,
        elems: [prim('<truncated>', type)],
        alive: true,
        tag: 'truncated',
      };
    }
    if (isVector(value)) {
      const children = prettyChildren(value);
      const rows = children.map((child) => prettyChildren(child.value));
      if (rows.some((row) => row.length > 0)) {
        return {
          id,
          ver: objects.get(name)?.version ?? 1,
          kind: 'matrix',
          type,
          rows: rows.map((row) => row.map((cell) => prim(cell.value.value ?? cell.value.display ?? '?', cell.value.type))),
          alive: true,
        };
      }
      return {
        id,
        ver: objects.get(name)?.version ?? 1,
        kind: 'array',
        type,
        elems: children.map((child) => prim(child.value.value ?? child.value.display ?? '?', child.value.type)),
        alive: true,
      };
    }
    if (isMap(value)) {
      const fields: Record<string, Val> = {};
      const children = prettyChildren(value);
      for (let index = 0; index + 1 < children.length; index += 2) {
        fields[children[index].value.value ?? children[index].name] = prim(children[index + 1].value.value ?? children[index + 1].value.display ?? '?', children[index + 1].value.type);
      }
      return { id, ver: objects.get(name)?.version ?? 1, kind: 'struct', type, fields, alive: true };
    }
    return {
      id,
      ver: objects.get(name)?.version ?? 1,
      kind: 'scalar',
      type,
      elems: [prim(value.value ?? value.display ?? '?', type)],
      alive: true,
    };
  }

  const steps: Step[] = snapshots.map((snapshot, index) => {
    const before = new Map<string, string>();
    for (const [name, state] of objects) before.set(name, objectSignature(state.obj));
    const vars: FrameVar[] = [];
    const dirty: Obj[] = [];
    const pointerDirty = new Set<ObjId>();
    const reachable = new Set<string>();
    const currentNames = new Set(snapshot.locals.map((local) => local.name));
    const removed: number[] = [];
    for (const [name, state] of objects) {
      if (!currentNames.has(name)) {
        removed.push(state.obj.id);
        objects.delete(name);
      }
    }
    for (const local of snapshot.locals) {
      if (local.value.kind === 'pointer') {
        const pointerId = buildPointerNode(local.value, pointerDirty, reachable);
        if (pointerId === undefined) {
          vars.push({ name: local.name, val: prim('nullptr', local.value.type), scope: 'local', bindingId: bindingOf(local.name) });
        } else {
          vars.push({ name: local.name, val: { k: 'ref', id: pointerId }, scope: 'local', bindingId: bindingOf(local.name) });
        }
        continue;
      }
      const id = objectFor(local.name, local.value);
      vars.push({ name: local.name, val: { k: 'ref', id }, scope: 'local', bindingId: bindingOf(local.name) });
      const after = objectSignature(objects.get(local.name)!.obj);
      if (before.get(local.name) !== after) dirty.push(objects.get(local.name)!.obj);
    }
    for (const id of pointerDirty) {
      const address = [...pointerIds.entries()].find(([, value]) => value === id)?.[0];
      const obj = address ? pointerObjects.get(address) : undefined;
      if (obj) dirty.push(obj);
    }
    for (const address of pointerIds.keys()) {
      if (!reachable.has(address)) {
        pointerIds.delete(address);
        pointerSignatures.delete(address);
      }
    }    return {
      i: index,
      file,
      line: snapshot.line,
      kind: index === 0 ? 'call' : index === snapshots.length - 1 ? 'return' : 'line',
      frames: [{ depth: 0, fn: snapshot.function || 'main', line: snapshot.line, file, vars }],
      dirty,
      removed,
    };
  });

  return {
    meta: { language: 'cpp', files: [{ id: file, path: file }], completed },
    steps,
    output,
  };
}
