import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '@/editor/templates';
import { runC } from '@engine/cinterp';
import { collectPanels, parseDirectives } from '@shared/directives';

describe('编辑器示例模板', () => {
  const cTemplates = TEMPLATES.filter((template) => template.language !== 'python');

  it.each(cTemplates.map((template) => [template.name, template] as const))('%s 可在 C 解释器上运行', (_name, template) => {
    const files = template.files.map((file) => ({ id: file.id, path: file.path, source: file.source }));
    const trace = runC({ files, entry: template.entryId, stdin: template.stdin ?? '' });
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(trace.steps.length).toBeGreaterThan(5);
    const entry = template.files.find((file) => file.id === template.entryId) ?? template.files[0];
    // 允许没有 @panel（如指针交换模板）——此时由类型推断或调用栈面板展示
    expect(parseDirectives(entry.source)).toBeInstanceOf(Map);
  });
});

describe('数组访问高亮数据', () => {
  it('数组读写会产生 touches 记录', () => {
    const source = [
      'int A[4];',
      'int main() {',
      '  A[1] = 5;',
      '  int x = A[1];',
      '  return x;',
      '}',
    ].join('\n');
    const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source }], entry: 'main.c' });
    expect(trace.error).toBeUndefined();
    const touches = trace.steps.flatMap((step) => step.touches ?? []);
    expect(touches.some((touch) => touch.kind === 'write')).toBe(true);
    expect(touches.some((touch) => touch.kind === 'read')).toBe(true);
  });
});
