import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '@content/catalog/registry';
import { PLANNED } from '@content/catalog/plan';
import { CONCEPTS } from '@content/concepts/index';
import { LECTURES } from '@content/lectures/index';
import { linksForLecture } from '@/lectures/link';
import { theorySceneForLecture } from '@/lectures/scenes';
import { sceneFor } from '@content/concepts/scenes';

describe('讲义知识图谱数据', () => {
  it('程序设计 10 份、数据结构 9 份、算法 27 份、暑期实践 8 份，顺序连续', () => {
    const prog = LECTURES.filter((lecture) => lecture.course === 'prog').sort((a, b) => a.order - b.order);
    const ds = LECTURES.filter((lecture) => lecture.course === 'ds').sort((a, b) => a.order - b.order);
    const algo = LECTURES.filter((lecture) => lecture.course === 'algo').sort((a, b) => a.order - b.order);
    const summer = LECTURES.filter((lecture) => lecture.course === 'summer').sort((a, b) => a.order - b.order);
    expect(prog).toHaveLength(10);
    expect(ds).toHaveLength(9);
    expect(algo).toHaveLength(27);
    expect(summer).toHaveLength(8);
    for (const list of [prog, ds, algo, summer]) {
      list.forEach((lecture, index) => expect(lecture.order).toBe(index + 1));
    }
    expect(new Set(LECTURES.map((lecture) => lecture.id)).size).toBe(LECTURES.length);
    expect(LECTURES).toHaveLength(54);
  });

  it('每份讲义都有知识点与例题，且内容非空', () => {
    for (const lecture of LECTURES) {
      expect(lecture.title.length, lecture.id).toBeGreaterThan(0);
      expect(lecture.summary.length, lecture.id).toBeGreaterThan(10);
      expect(lecture.points.length, lecture.id).toBeGreaterThanOrEqual(3);
      expect(lecture.examples.length, lecture.id).toBeGreaterThanOrEqual(1);
      for (const point of lecture.points) {
        expect(point.title.length, lecture.id).toBeGreaterThan(1);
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

  it('算法设计讲义能关联到动画或理论图解', () => {
    const covered = LECTURES.filter((lecture) => {
      const links = linksForLecture(lecture);
      return links.algorithms.length > 0 || Boolean(theorySceneForLecture(lecture));
    });
    expect(covered.length).toBeGreaterThanOrEqual(51);
    for (const lecture of LECTURES) {
      const links = linksForLecture(lecture);
      const specific = links.missing.filter((label) => label !== '该讲义的动画尚未覆盖');
      if (specific.length > 0) {
        expect(theorySceneForLecture(lecture), `${lecture.id} 缺少待补全项的理论图解`).toBeTruthy();
      }
    }
    const lp = LECTURES.find((lecture) => /线性规划/.test(lecture.title));
    const np = LECTURES.find((lecture) => /NP/.test(lecture.title));
    const svm = LECTURES.find((lecture) => /SVM|支持向量机/.test(lecture.title));
    expect(lp && theorySceneForLecture(lp)).toBe('lp');
    expect(np && theorySceneForLecture(np)).toBe('np');
    expect(svm && theorySceneForLecture(svm)).toBe('svm');
  });

  it('每份讲义至少有算法动画或理论图解', () => {
    for (const lecture of LECTURES) {
      const links = linksForLecture(lecture);
      expect(links.algorithms.length > 0 || Boolean(theorySceneForLecture(lecture)), `${lecture.id} 没有可视化入口`).toBe(true);
    }
  });

  it('理论图解 ID 都能在场景库中找到', () => {
    for (const lecture of LECTURES) {
      const id = theorySceneForLecture(lecture);
      if (id) expect(sceneFor(id), `${lecture.id} -> ${id}`).toBeDefined();
    }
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
