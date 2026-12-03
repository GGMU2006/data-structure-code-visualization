import { describe, expect, it } from 'vitest';
import { buildVariantUrl, normalizeVariantId } from '@/pages/algorithmVariant';

const VARIANTS = [{ id: 'vector' }];

describe('教学 variant URL 语义', () => {
  it('只接受已注册变体，非法值回退 base', () => {
    expect(normalizeVariantId('vector', VARIANTS)).toBe('vector');
    expect(normalizeVariantId('base', VARIANTS)).toBe('base');
    expect(normalizeVariantId('foo', VARIANTS)).toBe('base');
    expect(normalizeVariantId(undefined, VARIANTS)).toBe('base');
    expect(normalizeVariantId('vector', undefined)).toBe('base');
  });

  it('切换 variant 保留算法查询参数', () => {
    const search = '?route=algorithm&id=sort/count';
    expect(buildVariantUrl('/index.html', search, 'vector')).toBe('/index.html?route=algorithm&id=sort%2Fcount&variant=vector');
    expect(buildVariantUrl('/index.html', `${search}&variant=vector`, 'base')).toBe('/index.html?route=algorithm&id=sort%2Fcount');
  });
});
