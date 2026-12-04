import { describe, expect, it } from 'vitest';
import { ALGORITHM_MAP } from '@content/catalog/registry';

describe('静态链表讲解与代码命名同步', () => {
  it('讲解、章节与 @panel 使用 values/nxt，不再出现 data/next', () => {
    const meta = ALGORITHM_MAP.get('linear/static-list');
    expect(meta).toBeDefined();
    const source = meta?.files[meta.entry] ?? '';
    const text = `${meta?.subtitle ?? ''}\n${(meta?.sections ?? []).map((section) => `${section.title}\n${section.body}`).join('\n')}\n${meta?.beginner ?? ''}`;
    expect(source).toContain('int values[');
    expect(source).toContain('int nxt[');
    expect(source).toContain('@panel values');
    expect(source).toContain('@panel nxt');
    expect(source).not.toMatch(/\bdata\b/);
    expect(source).not.toMatch(/\bnext\b/);
    expect(text).not.toMatch(/\bdata\b/);
    expect(text).not.toMatch(/\bnext\b/);
    expect(text).toContain('values');
    expect(text).toContain('nxt');
  });
});
