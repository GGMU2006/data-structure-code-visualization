import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '@content/problems/index';
import { PROBLEM_THINKING } from '@content/problems/thinking';
import { LECTURES } from '@content/lectures/index';
import { LECTURE_DETAILS } from '@content/lectures/details';
import { sceneFor } from '@content/concepts/scenes';
import { theorySceneForLecture } from '@/lectures/scenes';
import { linksForLecture } from '@/lectures/link';

describe('华东师大课程内容完整性', () => {
  it('ECNU OJ 共 88 题：728 题单 68 + 1040 题单 9 + 数据结构补充 11', () => {
    const ecnu = PROBLEMS.filter((problem) => problem.platform === 'ecnu');
    expect(ecnu).toHaveLength(88);
    expect(ecnu.filter((problem) => problem.pid.startsWith('1040-'))).toHaveLength(9);
    expect(new Set(PROBLEMS.map((problem) => problem.id)).size).toBe(PROBLEMS.length);
    for (const problem of ecnu) {
      expect(problem.samples.length, problem.id).toBeGreaterThan(0);
      expect(PROBLEM_THINKING[problem.id]?.length ?? 0, problem.id).toBeGreaterThan(100);
    }
  });

  it('暑期编程综合实践 8 讲均有精读正文、算法/图解入口和主题图解', () => {
    const summer = LECTURES.filter((lecture) => lecture.course === 'summer');
    expect(summer).toHaveLength(8);
    for (const lecture of summer) {
      expect(LECTURE_DETAILS[lecture.id], lecture.id).toBeTruthy();
      const scene = theorySceneForLecture(lecture);
      expect(scene, lecture.id).toBeTruthy();
      expect(sceneFor(scene!), `${lecture.id} -> ${scene}`).toBeTruthy();
    }
  });

  it('每道题都有可读的样例输入与答案，不出现“见题面”占位', () => {
    for (const problem of PROBLEMS) {
      expect(problem.samples.length, problem.id).toBeGreaterThan(0);
      for (const sample of problem.samples) {
        expect(sample.input.trim().length, `${problem.id} 样例输入为空`).toBeGreaterThan(0);
        expect(sample.output.trim().length, `${problem.id} 样例答案为空`).toBeGreaterThan(0);
        expect(sample.output, `${problem.id} 仍为占位答案`).not.toContain('见题面');
        expect(sample.output, `${problem.id} 仍为占位答案`).not.toContain('按题面自测');
      }
    }
  });

  it('ECNU 728 手工补齐的样例答案与题面一致', () => {
    const byId = new Map(PROBLEMS.map((problem) => [problem.id, problem]));
    expect(byId.get('eoj728-1008')!.samples[0].output).toContain('-2147483648 2147483647');
    expect(byId.get('eoj728-1025')!.samples[0].output).toBe('2.718282');
    expect(byId.get('eoj728-1044')!.samples[0].output).toBe('1\n-1\n4');
    expect(byId.get('eoj728-1046')!.samples[0].output).toBe('4');
    expect(byId.get('eoj728-1065')!.samples[0].output).toBe('1 4 7\n2 5 8\n3 6 9');
  });

  it('数据结构图谱能跳到 EOJ 补充题', () => {
    const stack = LECTURES.find((lecture) => lecture.id === 'ds-stack-queue')!;
    expect(linksForLecture(stack).problems.map((problem) => problem.id)).toEqual(expect.arrayContaining(['eoj-3213', 'eoj-1292', 'eoj-3171']));
    const prim = LECTURES.find((lecture) => lecture.id === 'ds-prim')!;
    expect(linksForLecture(prim).problems.map((problem) => problem.id)).toEqual(expect.arrayContaining(['eoj-2067', 'eoj-3247']));
    const tree = LECTURES.find((lecture) => lecture.id === 'ds-tree')!;
    expect(linksForLecture(tree).problems.map((problem) => problem.id)).toContain('eoj-4900');
  });

  it('四门课的每一讲都至少有一道配套练习/项目题', () => {
    const empty: string[] = [];
    for (const lecture of LECTURES) {
      if (linksForLecture(lecture).problems.length === 0) empty.push(`${lecture.course}/${lecture.id}`);
    }
    expect(empty).toEqual([]);
  });

  it('没有专属动画的题必须有参考代码', () => {
    for (const problem of PROBLEMS) {
      if (problem.relatedAlgorithms.length === 0) {
        expect(problem.solution?.code.trim().length, problem.id).toBeGreaterThan(20);
      }
    }
  });

  it('暑期讲义能跳到对应 ECNU 题目', () => {
    const io = LECTURES.find((lecture) => lecture.id === 'summer-io')!;
    expect(linksForLecture(io).problems.map((problem) => problem.id)).toContain('eoj728-1001');
    const dp = LECTURES.find((lecture) => lecture.id === 'summer-dp')!;
    expect(linksForLecture(dp).problems.map((problem) => problem.id)).toContain('eoj728-1052');
  });
});
