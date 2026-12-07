import { describe, expect, it } from 'vitest';
import { describeTraceStatus } from '@/player/traceStatusText';
import type { TraceMeta } from '@shared/trace';

const meta = (patch: Partial<TraceMeta>): TraceMeta => ({
  language: 'c',
  files: [{ id: 'main.c', path: 'main.c' }],
  ...patch,
});

describe('S2-04 状态条文案', () => {
  it('完整执行且无截断：不显示状态条', () => {
    expect(describeTraceStatus(meta({ completed: true }), 10)).toBeNull();
  });

  it('轨迹截断但 stdout 完整：按钮是“查看完整输出”', () => {
    const text = describeTraceStatus(meta({ completed: true, truncated: true, limitsHit: 'traceSteps' }), 40);
    expect(text?.label).toBe('轨迹截断');
    expect(text?.message).toBe('动画只录制了部分步骤（步骤录制预算），完整执行已结束。');
    expect(text?.finalLabel).toBe('查看完整输出');
    expect(text?.tone).toBe('partial');
  });

  it('只有 stdout 被截断：显示“输出截断”，按钮是“查看保留输出”', () => {
    const text = describeTraceStatus(meta({ completed: true, outputTruncated: true }), 1000);
    expect(text?.label).toBe('输出截断');
    expect(text?.message).toContain('只保留了前 1000 字节');
    expect(text?.finalLabel).toBe('查看保留输出');
    expect(text?.tone).toBe('partial');
  });

  it('轨迹与 stdout 同时截断：message 点明 stdout 也已截断，按钮是“查看保留输出”', () => {
    const text = describeTraceStatus(
      meta({ completed: true, truncated: true, outputTruncated: true, limitsHit: 'traceBytes' }),
      1000,
    );
    expect(text?.label).toBe('轨迹截断');
    expect(text?.message).toContain('轨迹字节预算');
    expect(text?.message).toContain('stdout 也已截断');
    expect(text?.finalLabel).toBe('查看保留输出');
  });

  it('超时未完成：tone=incomplete，按钮是“查看保留输出”（没有走完就没有完整输出）', () => {
    const text = describeTraceStatus(meta({ truncated: true, limitsHit: 'time' }), 0);
    expect(text?.label).toBe('轨迹截断');
    expect(text?.message).toBe('动画只录制了部分步骤（运行时间预算），执行未结束。');
    expect(text?.tone).toBe('incomplete');
    expect(text?.finalLabel).toBe('查看保留输出');
  });

  it('运行错误未完成：显示“执行未完成”，按钮是“查看保留输出”', () => {
    const text = describeTraceStatus(meta({ limitsHit: 'depth' }), 0);
    expect(text?.label).toBe('执行未完成');
    expect(text?.message).toContain('调用深度预算');
    expect(text?.tone).toBe('incomplete');
    expect(text?.finalLabel).toBe('查看保留输出');
  });
  it('运行时错误：原因显示为「运行错误」而不是「执行预算」', () => {
    const text = describeTraceStatus(meta({ completed: false }), 0, true);
    expect(text?.label).toBe('执行未完成');
    expect(text?.message).toContain('运行错误');
    expect(text?.message).not.toContain('执行预算');
    expect(text?.finalLabel).toBe('查看保留输出');
  });
});
