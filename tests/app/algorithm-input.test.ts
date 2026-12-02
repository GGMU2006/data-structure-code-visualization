import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savedAlgorithmInput } from '@/pages/algorithmInput';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

describe('算法输入恢复', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemoryStorage()));

  it('保存 10 后返回，自动运行使用 10 而不是默认预设', () => {
    localStorage.setItem('codeverse:algo-input:dp/climb-stairs', '10');
    expect(savedAlgorithmInput('dp/climb-stairs', '5')).toBe('10');
  });

  it('没有保存或存储损坏时回退预设', () => {
    expect(savedAlgorithmInput('dp/climb-stairs', '5')).toBe('5');
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('denied'); } });
    expect(savedAlgorithmInput('dp/climb-stairs', '5')).toBe('5');
  });
});
