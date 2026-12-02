import { describe, expect, it, vi, beforeEach } from 'vitest';
import { readStickyValue } from '@/hooks/useStickyState';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

const validDifficulty = (value: unknown): value is 'all' | 1 | 2 | 3 => value === 'all' || value === 1 || value === 2 || value === 3;

describe('持久化值校验', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemoryStorage()));

  it('null、损坏 JSON、错误对象与未知枚举回退默认值', () => {
    localStorage.setItem('a', 'null');
    expect(readStickyValue('a', 'all')).toBe('all');
    localStorage.setItem('b', '{broken');
    expect(readStickyValue('b', 'all')).toBe('all');
    localStorage.setItem('c', JSON.stringify({ bad: true }));
    expect(readStickyValue('c', 'all', (value): value is string => typeof value === 'string')).toBe('all');
    localStorage.setItem('d', JSON.stringify(99));
    expect(readStickyValue('d', 'all', validDifficulty)).toBe('all');
    localStorage.setItem('e', JSON.stringify(2));
    expect(readStickyValue('e', 'all', validDifficulty)).toBe(2);
  });
});
