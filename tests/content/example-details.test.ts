import { describe, expect, it } from 'vitest';
import { LECTURES } from '@content/lectures/index';
import { EXAMPLE_DETAILS, getExampleDetail } from '@content/lectures/example-details';
import { EXAMPLE_ALGORITHM_LINKS } from '@content/lectures/example-algorithm-links';
import { getAlgorithm } from '@content/catalog/registry';

describe('图谱例题代码与讲解覆盖', () => {
  it('所有已写明细都能对应到真实例题', () => {
    const keys = new Set<string>();
    for (const lecture of LECTURES) {
      for (const example of lecture.examples) keys.add(`${lecture.id}::${example.title}`);
    }
    for (const key of Object.keys(EXAMPLE_DETAILS)) expect(keys.has(key), key).toBe(true);
    for (const key of Object.keys(EXAMPLE_ALGORITHM_LINKS)) expect(keys.has(key), key).toBe(true);
  });

  it('已写明的代码与讲解非空，映射的动画 ID 存在', () => {
    for (const [key, detail] of Object.entries(EXAMPLE_DETAILS)) {
      if (detail.code !== undefined) expect(detail.code.trim().length, key).toBeGreaterThan(0);
      if (detail.explanation !== undefined) expect(detail.explanation.trim().length, key).toBeGreaterThan(20);
      for (const id of detail.algorithms ?? []) expect(getAlgorithm(id), `${key} -> ${id}`).toBeTruthy();
    }
    for (const [key, ids] of Object.entries(EXAMPLE_ALGORITHM_LINKS)) {
      for (const id of ids) expect(getAlgorithm(id), `${key} -> ${id}`).toBeTruthy();
    }
  });

  it('程序设计/数据结构/核心算法例题至少有代码或对应动画', () => {
    let covered = 0;
    let total = 0;
    for (const lecture of LECTURES) {
      for (const example of lecture.examples) {
        total += 1;
        const detail = getExampleDetail(lecture.id, example);
        const mapped = EXAMPLE_ALGORITHM_LINKS[`${lecture.id}::${example.title}`];
        if (detail.code || mapped?.length) covered += 1;
      }
    }
    expect(total).toBe(158);
    expect(covered).toBeGreaterThanOrEqual(80);
  });

  it('代表性例题有可直接展开的讲解', () => {
    const calc = LECTURES.find((item) => item.id === 'prog-ch2-types')!.examples.find((item) => item.title === '3/2 与 3.0/2')!;
    const calcDetail = getExampleDetail('prog-ch2-types', calc);
    expect(calcDetail.code).toContain('3.0 / 2');
    expect(calcDetail.explanation).toContain('整数除法');

    const seq = LECTURES.find((item) => item.id === 'ds-linear')!.examples[0];
    expect(getExampleDetail('ds-linear', seq).code).toContain('insertSeq');
  });
});
