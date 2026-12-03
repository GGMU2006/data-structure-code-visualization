import { describe, expect, it } from 'vitest';
import { THEMES } from '@/state/settings';

describe('主题配置', () => {
  it('提供五套主题，包含浅色与赛博朋克', () => {
    expect(THEMES).toHaveLength(5);
    expect(THEMES.map((item) => item.id)).toEqual(['deepspace', 'neon', 'matrix', 'light', 'cyberpunk']);
    expect(THEMES.find((item) => item.id === 'light')?.name).toBe('浅色');
    expect(THEMES.find((item) => item.id === 'cyberpunk')?.name).toBe('赛博朋克');
  });
});
