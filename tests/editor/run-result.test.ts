import { describe, expect, it } from 'vitest';
import { describeRunResult, describeStaleReason } from '@/editor/runResult';

describe('S2-02 结果归属', () => {
  it('动画运行：带 runId、输入字符数与步数', () => {
    expect(describeRunResult({ runId: 'edit-ab12', mode: 'animate', inputLength: 12, steps: 34 })).toBe(
      '动画 edit-ab12 · 输入 12 字符 · 34 步',
    );
    expect(describeRunResult({ runId: 'edit-ab12', mode: 'animate', inputLength: 0, steps: 3 })).toBe(
      '动画 edit-ab12 · 无输入 · 3 步',
    );
  });

  it('真实编译运行：明确标注“无动画”，不冒充动画结果', () => {
    const text = describeRunResult({ runId: 'compile-cd34', mode: 'real', inputLength: 5 });
    expect(text).toBe('真实 g++ compile-cd34 · 输入 5 字符 · 无动画');
    expect(text.includes('无动画')).toBe(true);
    expect(text.includes('步')).toBe(false);
  });
});

describe('S2-02 结果过期原因', () => {
  it('单项变化', () => {
    expect(describeStaleReason({ source: true, input: false, config: false })).toBe('代码已修改');
    expect(describeStaleReason({ source: false, input: true, config: false })).toBe('输入已修改');
    expect(describeStaleReason({ source: false, input: false, config: true })).toBe('结构配置已修改');
  });

  it('多项同时变化按固定顺序合并', () => {
    expect(describeStaleReason({ source: true, input: true, config: false })).toBe('代码与输入已修改');
    expect(describeStaleReason({ source: true, input: true, config: true })).toBe('代码、输入与结构配置已修改');
    expect(describeStaleReason({ source: false, input: true, config: true })).toBe('输入与结构配置已修改');
  });

  it('没有变化返回 null', () => {
    expect(describeStaleReason({ source: false, input: false, config: false })).toBeNull();
  });
});
