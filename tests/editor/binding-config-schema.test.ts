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
}

const KEY = 'codeverse:binding:S1 工程:main.cpp';

describe('S2-01 结构绑定配置 schema', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemoryStorage()));

  it('保存后包含绑定身份字段，读回保留', () => {
    saveEditorBinding('S1 工程', 'main.cpp', {
      kind: 'tree',
      variable: 'root',
      variableBindingId: 'b1',
      leftField: 'left',
      rightField: 'right',
    });
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    expect(raw.variableBindingId).toBe('b1');
    expect(loadEditorBinding('S1 工程', 'main.cpp')).toEqual({
      kind: 'tree',
      variable: 'root',
      variableBindingId: 'b1',
      leftField: 'left',
      rightField: 'right',
    });
  });

  it('旧配置（无身份字段）仍可读，只是没有身份', () => {
    localStorage.setItem(KEY, JSON.stringify({ kind: 'graph', variable: 'G', n: 4, directed: false }));
    const loaded = loadEditorBinding('S1 工程', 'main.cpp');
    expect(loaded).toEqual({ kind: 'graph', variable: 'G', n: 4, directed: false });
    expect(loaded?.variableBindingId).toBeUndefined();
  });

  it('身份字段类型异常时丢弃该字段，不把脏值当成身份', () => {
    localStorage.setItem(KEY, JSON.stringify({ kind: 'tree', variable: 'root', variableBindingId: 42 }));
    const loaded = loadEditorBinding('S1 工程', 'main.cpp');
    expect(loaded?.variable).toBe('root');
    expect(loaded?.variableBindingId).toBeUndefined();
  });

  it('损坏 JSON/缺少变量时返回 null', () => {
    localStorage.setItem(KEY, '{broken');
    expect(loadEditorBinding('S1 工程', 'main.cpp')).toBeNull();
    localStorage.setItem(KEY, JSON.stringify({ kind: 'tree' }));
    expect(loadEditorBinding('S1 工程', 'main.cpp')).toBeNull();
  });
});
