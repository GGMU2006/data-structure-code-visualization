import { describe, expect, it } from 'vitest';
import { routeKey } from '@/app/router';

describe('C08 编辑器路由生命周期', () => {
  it('消费 algo/template 参数时不改变 routeKey', () => {
    expect(routeKey({ name: 'editor', algo: 'dp/lcs' })).toBe('editor');
    expect(routeKey({ name: 'editor' })).toBe('editor');
    expect(routeKey({ name: 'editor', template: 'bubble' })).toBe('editor');
  });
});
