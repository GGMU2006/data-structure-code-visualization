import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadEditorBinding, saveEditorBinding } from '@/editor/bindingConfig';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  clear() {
    this.data.clear();
  }
}

const KEY = 'codeverse:binding:p1:main.cpp';

describe('S2-03 绑定配置：表示法与字段名持久化', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemoryStorage()));

  it('保存边表配置后能读回表示法、u/v/w 字段', () => {
    saveEditorBinding('p1', 'main.cpp', {
      kind: 'graph',
      variable: 'edges',
      variableBindingId: 'b2',
      representation: 'edgeList',
      uField: 'from',
      vField: 'to',
      wField: 'weight',
      directed: true,
      start: 0,
    });
    expect(loadEditorBinding('p1', 'main.cpp')).toEqual({
      kind: 'graph',
      variable: 'edges',
      variableBindingId: 'b2',
      representation: 'edgeList',
      uField: 'from',
      vField: 'to',
      wField: 'weight',
      directed: true,
      start: 0,
    });
  });

  it('非法表示法被丢弃（回退为矩阵），空字段名被丢弃', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ kind: 'graph', variable: 'G', representation: 'adjacency', uField: '  ', vField: 'v' }),
    );
    const loaded = loadEditorBinding('p1', 'main.cpp');
    expect(loaded?.representation).toBeUndefined();
    expect(loaded?.uField).toBeUndefined();
    expect(loaded?.vField).toBe('v');
  });

  it('旧配置没有表示法字段也能读，默认矩阵由解析层决定', () => {
    localStorage.setItem(KEY, JSON.stringify({ kind: 'graph', variable: 'G', n: 4 }));
    const loaded = loadEditorBinding('p1', 'main.cpp');
    expect(loaded?.representation).toBeUndefined();
    expect(loaded?.n).toBe(4);
  });
});
