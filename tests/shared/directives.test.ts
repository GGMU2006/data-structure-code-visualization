import { describe, expect, it } from 'vitest';
import { parseDirectives } from '@shared/directives';

describe('directive comments', () => {
  it('parses C style directives', () => {
    const source = [
      '#include <stdio.h>',
      '// @panel A kind=array label=数组A',
      'int main() {',
      '  // @note 比较 A[j] 与 A[min]',
      '  // @focus i, A[min]',
      '  // @kind compare',
      '  for (int j = 1; j < n; j++) {}',
      '  // @panel dp kind=matrix label=dp表 deps=up,left',
      '}',
    ].join('\n');
    const map = parseDirectives(source);
    expect(map.get(2)?.panels[0]).toMatchObject({ id: 'A', kind: 'array', label: '数组A' });
    expect(map.get(4)?.note).toBe('比较 A[j] 与 A[min]');
    expect(map.get(5)?.focus).toEqual(['i', 'A[min]']);
    expect(map.get(6)?.kind).toBe('compare');
    expect(map.get(8)?.panels[0]?.options).toEqual({ deps: 'up,left' });
  });

  it('parses Python style directives and ignores unknown kinds', () => {
    const source = ['# @note 初始化 dp 表', '# @panel dp kind=matrix kind=unknown', '# @kind nope'].join('\n');
    const map = parseDirectives(source);
    expect(map.get(1)?.note).toBe('初始化 dp 表');
    expect(map.get(2)?.panels[0]?.kind).toBe('matrix');
    expect(map.get(3)?.kind).toBeUndefined();
  });

  it('supports shorthand for list panels with options', () => {
    const map = parseDirectives('// @panel head kind=list label=单链表 field=next');
    expect(map.get(1)?.panels[0]).toMatchObject({
      id: 'head',
      kind: 'list',
      label: '单链表',
      options: { field: 'next' },
    });
  });
});
