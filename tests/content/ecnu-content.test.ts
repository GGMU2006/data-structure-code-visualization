import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '@content/problems/index';
import { PROBLEM_THINKING } from '@content/problems/thinking';
import { LECTURES } from '@content/lectures/index';
import { LECTURE_DETAILS } from '@content/lectures/details';
import { sceneFor } from '@content/concepts/scenes';
import { theorySceneForLecture } from '@/lectures/scenes';
import { linksForLecture } from '@/lectures/link';

describe('华东师大课程内容完整性', () => {
  it('ECNU OJ 共 79 题：728 题单 68 + 1040 题单 11', () => {
    const ecnu = PROBLEMS.filter((problem) => problem.platform === 'ecnu');
    expect(ecnu).toHaveLength(79);
    expect(ecnu.filter((problem) => problem.pid.startsWith('1040-'))).toHaveLength(11);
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

  it('暑期讲义能跳到对应 ECNU 题目', () => {
    const io = LECTURES.find((lecture) => lecture.id === 'summer-io')!;
    expect(linksForLecture(io).problems.map((problem) => problem.id)).toContain('eoj728-1001');
    const dp = LECTURES.find((lecture) => lecture.id === 'summer-dp')!;
    expect(linksForLecture(dp).problems.map((problem) => problem.id)).toContain('eoj728-1052');
  });
});
