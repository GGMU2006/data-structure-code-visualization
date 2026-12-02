import { describe, expect, it } from 'vitest';
import { LECTURES } from '@content/lectures/index';
import { linksForLecture } from '@/lectures/link';
import { theorySceneForLecture } from '@/lectures/scenes';
import { LECTURE_DETAILS } from '@content/lectures/details';

const EXPECTED: Record<string, string> = {
  'prog-ch1-intro': 'prog-control',
  'prog-ch2-types': 'prog-memory',
  'prog-ch3-control-flow': 'prog-control',
  'prog-ch4-array-string': 'prog-array',
  'prog-ch5-functions': 'prog-call-stack',
  'prog-ch6-pointers': 'prog-memory',
  'prog-ch7-class-object': 'prog-class',
  'prog-ch8-operator-overload': 'prog-operator',
  'prog-ch9-inheritance': 'prog-inheritance',
  'prog-ch10-templates': 'prog-template',
};

describe('课程图解显式映射', () => {
  it('程序设计每一讲都绑定自己的主图解，而不是关键词猜测', () => {
    for (const [id, scene] of Object.entries(EXPECTED)) {
      const lecture = LECTURES.find((item) => item.id === id)!;
      expect(theorySceneForLecture(lecture), id).toBe(scene);
    }
  });

  it('类/继承/模板不会因为“函数/栈/数组”等词误关联到无关算法', () => {
    for (const id of ['prog-ch7-class-object', 'prog-ch9-inheritance', 'prog-ch10-templates']) {
      const lecture = LECTURES.find((item) => item.id === id)!;
      expect(linksForLecture(lecture).algorithms, id).toEqual([]);
    }
  });

  it('数据结构课程按讲义显式关联，Prim 不会跳到二叉树遍历', () => {
    const prim = LECTURES.find((item) => item.id === 'ds-prim')!;
    expect(linksForLecture(prim).algorithms.map((item) => item.id).sort()).toEqual(['graph/kruskal', 'graph/prim']);
    expect(theorySceneForLecture(prim)).toBe('mst');
    const disset = LECTURES.find((item) => item.id === 'ds-disset')!;
    expect(theorySceneForLecture(disset)).toBe('union-find');
  });
});

describe('精读内容的关键语义', () => {
  const text = Object.values(LECTURE_DETAILS)
    .flatMap((detail) => detail.sections.flatMap((section) => [section.paragraphs.join(''), section.example ?? '', section.tip ?? '']))
    .join('\n');

  it('主定理扩展版与 k 条件讲清楚', () => {
    expect(text).toContain('扩展版');
    expect(text).toContain('k=1');
    expect(text).toContain('Θ(n·lg² n)');
  });

  it('Prim 最终父边是 (3,2)=5', () => {
    expect(text).toContain('(3,2)=5');
    expect(text).toContain('总权 1+4+2+5+3=15');
  });

  it('Euler 不再把朴素删除写成线性，CAB 解释正确', () => {
    expect(text).toContain('最坏总代价可达 O(Σdeg(v)²)');
    expect(text).toContain('C 出栈后 B 仍在栈顶');
  });
});
