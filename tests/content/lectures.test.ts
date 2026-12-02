import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '@content/catalog/registry';
import { PLANNED } from '@content/catalog/plan';
import { CONCEPTS } from '@content/concepts/index';
import { LECTURES } from '@content/lectures/index';
import { linksForLecture } from '@/lectures/link';

describe('讲义知识图谱数据', () => {
  it('数据结构 9 份、算法 27 份，顺序连续', () => {
    const ds = LECTURES.filter((lecture) => lecture.course === 'ds').sort((a, b) => a.order - b.order);
    const algo = LECTURES.filter((lecture) => lecture.course === 'algo').sort((a, b) => a.order - b.order);
    expect(ds).toHaveLength(9);
    expect(algo).toHaveLength(27);
    for (const list of [ds, algo]) {
      list.forEach((lecture, index) => expect(lecture.order).toBe(index + 1));
    }
    expect(new Set(LECTURES.map((lecture) => lecture.id)).size).toBe(LECTURES.length);
  });

  it('每份讲义都有知识点与例题，且内容非空', () => {
    for (const lecture of LECTURES) {
      expect(lecture.title.length, lecture.id).toBeGreaterThan(0);
      expect(lecture.summary.length, lecture.id).toBeGreaterThan(10);
      expect(lecture.points.length, lecture.id).toBeGreaterThanOrEqual(3);
      expect(lecture.examples.length, lecture.id).toBeGreaterThanOrEqual(1);
      for (const point of lecture.points) {
        expect(point.title.length, lecture.id).toBeGreaterThan(2);
        expect(point.summary.length, lecture.id).toBeGreaterThan(10);
      }
    }
  });

  it('数据结构讲义全部能关联到动画；理论课允许标待补全', () => {
    const ds = LECTURES.filter((lecture) => lecture.course === 'ds');
    for (const lecture of ds) {
      const links = linksForLecture(lecture);
      expect(links.algorithms.length, `${lecture.id} 没有关联动画`).toBeGreaterThan(0);
    }
    const linkCount = LECTURES.filter((lecture) => linksForLecture(lecture).algorithms.length > 0).length;
    expect(linkCount).toBeGreaterThanOrEqual(28);
  });

  it('计划清单与已上线算法数量一致，新增算法已登记', () => {
    expect(PLANNED).toHaveLength(ALGORITHMS.length);
    const ids = new Set(PLANNED.map((item) => item.id));
    for (const id of ['dp/matrix-chain', 'dp/optimal-bst', 'graph/max-flow', 'graph/bipartite-match', 'graph/euler-circuit']) {
      expect(ids.has(id), id).toBe(true);
    }
  });
});

describe('知识点专题', () => {
  it('每个专题都指向已存在的算法动画', () => {
    const ids = new Set(ALGORITHMS.map((meta) => meta.id));
    expect(CONCEPTS.length).toBeGreaterThanOrEqual(15);
    for (const concept of CONCEPTS) {
      expect(ids.has(concept.algorithmId), concept.id).toBe(true);
      expect(concept.points.length).toBeGreaterThanOrEqual(3);
    }
  });
});
