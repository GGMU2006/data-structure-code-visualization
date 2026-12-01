import { describe, expect, it } from 'vitest';
import { collectPanels, parseDirectives } from '@shared/directives';

describe('directive comments', () => {
  it('attaches standalone directive lines to the next code line', () => {
    const source = [
      '#include <stdio.h>', // 1
      '// @panel A kind=array label=数组A', // 2
      'int main() {', // 3
      '  // @note 比较 A[j] 与 A[min]', // 4
      '  // @focus i, A[min]', // 5
      '  // @kind compare', // 6
      '  for (int j = 1; j < n; j++) {}', // 7
      '}', // 8
    ].join('\n');
    const map = parseDirectives(source);
    expect(map.get(3)?.panels[0]).toMatchObject({ id: 'A', kind: 'array', label: '数组A' });
    expect(map.get(7)?.note).toBe('比较 A[j] 与 A[min]');
    expect(map.get(7)?.focus).toEqual(['i', 'A[min]']);
    expect(map.get(7)?.kind).toBe('compare');
  });

  it('supports trailing directives on the same code line', () => {
    const source = 'int x = 1; // @note 初始化 x\nif (x) {} // @kind write';
    const map = parseDirectives(source);
    expect(map.get(1)?.note).toBe('初始化 x');
    expect(map.get(2)?.kind).toBe('write');
  });

  it('parses Python directives and ignores unknown kinds', () => {
    const source = [
      '# @note 初始化 dp 表', // 1
      '# @panel dp kind=matrix label=dp 表', // 2
      'dp = [[0] * 4 for _ in range(3)]', // 3
      'while True: # @kind nope', // 4
    ].join('\n');
    const map = parseDirectives(source);
    expect(map.get(3)?.note).toBe('初始化 dp 表');
    expect(map.get(3)?.panels[0]?.kind).toBe('matrix');
    expect(map.get(4)?.kind).toBeUndefined();
  });

  it('keeps panels declared at end of file', () => {
    const source = '// @panel head kind=list label=单链表 field=next\nreturn 0;';
    const map = parseDirectives(source);
    expect(collectPanels(map)).toHaveLength(1);
  });

  it('supports shorthand for list panels with options', () => {
    const map = parseDirectives('int x; // @panel head kind=list label=单链表 field=next');
    const panels = collectPanels(map);
    expect(panels[0]).toMatchObject({
      id: 'head',
      kind: 'list',
      label: '单链表',
      options: { field: 'next' },
    });
  });
});
