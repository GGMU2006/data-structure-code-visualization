import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * S2-01 接线守卫：EditorPage 的“算法深链导入”和“模板导入”两个 effect 必须真的调用 gate。
 * 这里做的是源码级接线断言（不是行为测试），防止后续改动把 gate 摘掉而单测仍然全绿。
 */
describe('S2-01 导入闸门接线', () => {
  const source = readFileSync(path.join(process.cwd(), 'src/pages/EditorPage.tsx'), 'utf8');

  it('算法深链导入调用 importGate', () => {
    expect(source).toContain('consumedAlgoGate.current.consume(importKey)');
    expect(source).toMatch(/if \(!consumedAlgoGate\.current\.consume\(importKey\)\) return;/);
  });

  it('模板导入调用 importGate', () => {
    expect(source).toContain('consumedTemplateGate.current.consume(template)');
    expect(source).toMatch(/if \(!template \|\| !consumedTemplateGate\.current\.consume\(template\)\) return;/);
  });

  it('两个 gate 都来自 createImportGate()，而不是手写比较', () => {
    expect(source).toContain('createImportGate()');
    expect(source).not.toContain('consumedAlgoRef');
    expect(source).not.toContain('consumedTemplateRef');
  });
});
