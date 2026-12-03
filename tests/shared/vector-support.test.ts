import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { VECTOR_SUPPORT_MATRIX, vectorSupportCounts, type VectorSupportStatus } from '@shared/vectorSupport';

const STATUS_MARKER: Record<VectorSupportStatus, string> = {
  verified: '✅',
  pending: '🟡',
  unimplemented: '⚪',
  unsupported: '⛔',
};

describe('vector 唯一支持矩阵', () => {
  it('ID 唯一、类别完整、状态合法', () => {
    const ids = VECTOR_SUPPORT_MATRIX.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const categories = new Set(VECTOR_SUPPORT_MATRIX.map((item) => item.category));
    for (const category of ['type', 'construct', 'assign', 'reference', 'function', 'method', 'algorithm', 'twoD', 'animation', 'entry']) {
      expect(categories.has(category as never)).toBe(true);
    }
    for (const item of VECTOR_SUPPORT_MATRIX) {
      expect(['verified', 'pending', 'unimplemented', 'unsupported']).toContain(item.status);
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.evidence.length).toBeGreaterThan(0);
    }
  });

  it('矩阵文档按 ID 校验状态，不只检查名称存在', () => {
    const doc = readFileSync(path.resolve('docs/VECTOR-SUPPORT-MATRIX.md'), 'utf8');
    const docStatuses = new Map<string, string>();
    for (const line of doc.split(/\r?\n/)) {
      const cells = line.split('|').map((cell) => cell.trim());
      if (cells.length < 5) continue;
      const id = cells[1];
      const status = cells[3];
      if (id && /^[a-zA-Z0-9-]+$/.test(id) && STATUS_MARKER[Object.keys(STATUS_MARKER).find((key) => STATUS_MARKER[key as VectorSupportStatus] === status) as VectorSupportStatus]) {
        docStatuses.set(id, status);
      }
    }
    for (const item of VECTOR_SUPPORT_MATRIX) {
      expect(doc).toContain(item.label);
      expect(docStatuses.get(item.id), `${item.id} 的文档状态应与代码矩阵一致`).toBe(STATUS_MARKER[item.status]);
    }
    expect(doc).toContain('唯一状态来源');
  });

  it('状态区分待验证、未实现与明确不支持', () => {
    const byId = new Map(VECTOR_SUPPORT_MATRIX.map((item) => [item.id, item]));
    expect(byId.get('assign-ref-param')?.status).toBe('verified');
    expect(byId.get('ref-const-write')?.status).toBe('verified');
    expect(byId.get('twoD-row-size')?.status).toBe('verified');
    expect(byId.get('twoD-row-empty')?.status).toBe('verified');
    expect(byId.get('twoD-zero-shape')?.status).toBe('verified');
    expect(byId.get('twoD-bounds')?.status).toBe('verified');
    expect(byId.get('entry-structured')?.status).toBe('verified');
    expect(byId.get('entry-mixed')?.status).toBe('verified');
    expect(byId.get('anim-panel-identity')?.status).toBe('verified');
    expect(byId.get('anim-diff')?.status).toBe('verified');
    expect(byId.get('anim-row-panel')?.status).toBe('verified');
    expect(byId.get('anim-performance')?.status).toBe('verified');
    expect(byId.get('algorithm-teaching')?.status).toBe('unimplemented');
    const counts = vectorSupportCounts();
    expect(counts.verified).toBeGreaterThan(0);
    expect(counts.pending).toBe(0);
    expect(counts.unimplemented).toBeGreaterThan(0);
    expect(counts.unsupported).toBeGreaterThan(0);
  });
});
