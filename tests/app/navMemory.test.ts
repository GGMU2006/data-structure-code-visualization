import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recallRoute, rememberRoute } from '@/app/navMemory';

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

describe('功能区导航记忆', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  it('算法详情、题库筛选、讲义、知识点、手册都能回到上次页面', () => {
    rememberRoute({ name: 'algorithm', id: 'sort/quick' });
    rememberRoute({ name: 'problems', tag: 'DP', focus: 'lc-70' });
    rememberRoute({ name: 'knowledge', lecture: 'algo-p13-linear-programming' });
    rememberRoute({ name: 'concept', id: 'stack' });
    rememberRoute({ name: 'handbook', slug: 'sorting' });

    expect(recallRoute('catalog', { name: 'catalog' })).toEqual({ name: 'algorithm', id: 'sort/quick' });
    expect(recallRoute('problems', { name: 'problems' })).toEqual({ name: 'problems', tag: 'DP', focus: 'lc-70' });
    expect(recallRoute('knowledge', { name: 'knowledge' })).toMatchObject({ name: 'knowledge', lecture: 'algo-p13-linear-programming' });
    expect(recallRoute('concepts', { name: 'concepts' })).toEqual({ name: 'concept', id: 'stack' });
    expect(recallRoute('handbook', { name: 'handbook' })).toEqual({ name: 'handbook', slug: 'sorting' });
  });

  it('编辑器只恢复工程本身，不用 ?algo 覆盖用户代码', () => {
    rememberRoute({ name: 'editor', algo: 'tree/huffman' });
    expect(recallRoute('editor', { name: 'editor' })).toEqual({ name: 'editor' });
  });

  it('没有记录或记录类型不匹配时回退默认入口', () => {
    expect(recallRoute('catalog', { name: 'catalog', category: 'sort' })).toEqual({ name: 'catalog', category: 'sort' });
    rememberRoute({ name: 'concept', id: 'dp' });
    expect(recallRoute('handbook', { name: 'handbook' })).toEqual({ name: 'handbook' });
  });

  it('损坏 JSON、null、未知枚举与失效 ID 都不会导致白屏', () => {
    localStorage.setItem('codeverse:nav-memory', '{broken');
    expect(recallRoute('catalog', { name: 'catalog' })).toEqual({ name: 'catalog' });
    localStorage.setItem('codeverse:nav-memory', 'null');
    expect(recallRoute('problems', { name: 'problems' })).toEqual({ name: 'problems' });
    localStorage.setItem(
      'codeverse:nav-memory',
      JSON.stringify({
        catalog: { name: 'algorithm', id: 'not/exist' },
        problems: { name: 'problems', tag: 42, focus: { bad: true } },
        concepts: { name: 'concept', id: 'not-exist' },
        knowledge: { name: 'knowledge', lecture: 'not-exist', theory: 'yes' },
        handbook: { name: 'nonsense' },
      }),
    );
    expect(recallRoute('catalog', { name: 'catalog' })).toEqual({ name: 'catalog' });
    expect(recallRoute('problems', { name: 'problems' })).toEqual({ name: 'problems', tag: undefined, focus: undefined });
    expect(recallRoute('concepts', { name: 'concepts' })).toEqual({ name: 'concepts' });
    expect(recallRoute('knowledge', { name: 'knowledge' })).toEqual({ name: 'knowledge', lecture: undefined, theory: false, read: false });
    expect(recallRoute('handbook', { name: 'handbook' })).toEqual({ name: 'handbook' });
  });
});
