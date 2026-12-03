import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { VECTOR_SUPPORT_MATRIX, vectorSupportCounts } from '@shared/vectorSupport';

describe('vector 唯一支持矩阵', () => {
  it('ID 唯一、类别完整、状态合法', () => {
    const ids = VECTOR_SUPPORT_MATRIX.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const categories = new Set(VECTOR_SUPPORT_MATRIX.map((item) => item.category));
    for (const category of ['type', 'construct', 'assign', 'reference', 'function', 'method', 'algorithm', 'twoD', 'animation', 'entry']) {
      expect(categories.has(category as never)).toBe(true);
    }
    for (const item of VECTOR_SUPPORT_MATRIX) {
      expect(['verified', 'pending', 'unsupported']).toContain(item.status);
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.evidence.length).toBeGreaterThan(0);
    }
  });

  it('矩阵文档逐项同步，避免状态分叉', () => {
    const doc = readFileSync(path.resolve('docs/VECTOR-SUPPORT-MATRIX.md'), 'utf8');
    for (const item of VECTOR_SUPPORT_MATRIX) {
      expect(doc).toContain(`| ${item.id} |`);
      expect(doc).toContain(item.label);
    }
    expect(doc).toContain('唯一状态来源');
  });

  it('VFR 与入口批次有明确状态', () => {
    const byId = new Map(VECTOR_SUPPORT_MATRIX.map((item) => [item.id, item]));
    expect(byId.get('assign-ref-param')?.status).toBe('verified');
    expect(byId.get('ref-const-write')?.status).toBe('verified');
    expect(byId.get('twoD-row-size')?.status).toBe('verified');
    expect(byId.get('entry-structured')?.status).toBe('verified');
    expect(byId.get('entry-mixed')?.status).toBe('verified');
    expect(byId.get('anim-panel-identity')?.status).toBe('pending');
    const counts = vectorSupportCounts();
    expect(counts.verified).toBeGreaterThan(0);
    expect(counts.pending).toBeGreaterThan(0);
    expect(counts.unsupported).toBeGreaterThan(0);
  });
});
