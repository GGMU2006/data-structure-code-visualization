import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '@content/catalog/registry';
import { PLANNED, PLANNED_MAP, PLANNED_TOTAL } from '@content/catalog/plan';
import { parseDirectives } from '@shared/directives';

const FORBIDDEN = [
  { pattern: /\bgoto\b/, message: '不支持 goto' },
  { pattern: /std::/, message: '不支持 C++ STL' },
  { pattern: /\bvector\s*</, message: '不支持 vector' },
  { pattern: /\bqsort\s*\(/, message: '请手写排序而非 qsort' },
  { pattern: /#include\s*<bits\//, message: '请使用标准 C 头文件' },
];

describe('内容清单', () => {
  it('规划清单为 98 条且 id 唯一', () => {
    expect(PLANNED_TOTAL).toBe(98);
    expect(new Set(PLANNED.map((item) => item.id)).size).toBe(PLANNED.length);
  });

  it('已上线条目都在规划清单内，且标题/分类/难度一致', () => {
    for (const meta of ALGORITHMS) {
      const planned = PLANNED_MAP.get(meta.id);
      expect(planned, `算法 ${meta.id} 不在 plan.ts 中`).toBeDefined();
      if (!planned) continue;
      expect(meta.title).toBe(planned.title);
      expect(meta.category).toBe(planned.category);
      expect(meta.difficulty).toBe(planned.difficulty);
    }
  });

  it('没有漏掉规划清单里的重复实现', () => {
    const ids = ALGORITHMS.map((meta) => meta.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(ALGORITHMS.map((meta) => [meta.title, meta] as const))('内容规范 · %s', (_title, meta) => {
  it('元数据齐全', () => {
    expect(meta.subtitle.length).toBeGreaterThan(4);
    expect(meta.subtitle.length).toBeLessThanOrEqual(60);
    expect(meta.sections.length).toBeGreaterThanOrEqual(2);
    expect(meta.complexity.time.length).toBeGreaterThan(0);
    expect(meta.complexity.space.length).toBeGreaterThan(0);
    expect(meta.expectedOutput.trim().length).toBeGreaterThan(0);
    expect(meta.files[meta.entry], `缺少入口文件 ${meta.entry}`).toBeTruthy();
  });

  it('输入预设可用', () => {
    expect(meta.input, '缺少输入预设').toBeDefined();
    if (!meta.input) return;
    expect(meta.input.presets.length).toBeGreaterThanOrEqual(2);
    expect(meta.input.defaultIndex ?? 0).toBeLessThan(meta.input.presets.length);
    for (const preset of meta.input.presets) {
      expect(preset.text.length).toBeGreaterThan(0);
    }
  });

  it('讲解注释达到下限（≥4 条 note、≥3 处 focus）', () => {
    const map = parseDirectives(meta.files[meta.entry]);
    let notes = 0;
    let focus = 0;
    for (const directive of map.values()) {
      if (directive.note) notes += 1;
      if (directive.focus?.length) focus += 1;
    }
    expect(notes, '@note 太少').toBeGreaterThanOrEqual(4);
    expect(focus, '@focus 太少').toBeGreaterThanOrEqual(3);
  });

  it('不使用解释器不支持的语法', () => {
    const source = meta.files[meta.entry];
    for (const rule of FORBIDDEN) {
      expect(rule.pattern.test(source), rule.message).toBe(false);
    }
  });
});
