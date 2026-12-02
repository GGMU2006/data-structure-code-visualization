import { describe, expect, it } from 'vitest';
import { CONCEPTS } from '@content/concepts/index';
import { CONCEPT_SCENES, sceneFor } from '@content/concepts/scenes';

describe('知识点独立图解', () => {
  it('每个知识点都有独立分镜，而不是复用算法动画', () => {
    for (const topic of CONCEPTS) {
      const scene = sceneFor(topic.id);
      expect(scene, `${topic.id} 缺少独立图解`).toBeTruthy();
      expect(scene!.frames.length, topic.id).toBeGreaterThanOrEqual(3);
      expect(scene!.frames.length, topic.id).toBeLessThanOrEqual(8);
    }
  });

  it('分镜几何与引用合法', () => {
    for (const [id, scene] of Object.entries(CONCEPT_SCENES)) {
      expect(scene.width).toBe(900);
      expect(scene.height).toBe(430);
      for (const [index, frame] of scene.frames.entries()) {
        expect(frame.title.length, `${id}#${index}`).toBeGreaterThan(2);
        expect(frame.note.length, `${id}#${index}`).toBeGreaterThan(12);
        expect(frame.nodes.length, `${id}#${index}`).toBeGreaterThan(0);
        const ids = new Set(frame.nodes.map((node) => node.id));
        expect(ids.size, `${id}#${index} 节点 id 重复`).toBe(frame.nodes.length);
        for (const node of frame.nodes) {
          expect(node.x, `${id}#${index}/${node.id}`).toBeGreaterThanOrEqual(0);
          expect(node.x, `${id}#${index}/${node.id}`).toBeLessThanOrEqual(scene.width);
          expect(node.y, `${id}#${index}/${node.id}`).toBeGreaterThanOrEqual(0);
          expect(node.y, `${id}#${index}/${node.id}`).toBeLessThanOrEqual(scene.height);
        }
        for (const edge of frame.edges ?? []) {
          expect(ids.has(edge.from), `${id}#${index} 边起点 ${edge.from}`).toBe(true);
          expect(ids.has(edge.to), `${id}#${index} 边终点 ${edge.to}`).toBe(true);
        }
      }
    }
  });

  it('理论课图解覆盖线性规划 / NP / SVM / 数论 / 摊还', () => {
    for (const id of ['lp', 'np', 'svm', 'number', 'amortized']) {
      expect(CONCEPT_SCENES[id], id).toBeTruthy();
    }
  });
});
