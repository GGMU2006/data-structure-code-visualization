import { describe, expect, it } from 'vitest';
import { LECTURES } from '@content/lectures/index';
import { LECTURE_DETAILS } from '@content/lectures/details';

describe('讲义精读正文', () => {
  it('54 份讲义都有可阅读的精读正文', () => {
    expect(Object.keys(LECTURE_DETAILS)).toHaveLength(54);
    for (const lecture of LECTURES) {
      const detail = LECTURE_DETAILS[lecture.id];
      expect(detail, `${lecture.id} 缺少精读正文`).toBeTruthy();
      expect(detail.sections.length, lecture.id).toBeGreaterThanOrEqual(5);
      const chars = detail.sections.reduce(
        (sum, section) => sum + section.paragraphs.join('').length + (section.example?.length ?? 0) + (section.tip?.length ?? 0),
        0,
      );
      expect(chars, `${lecture.id} 正文太短（${chars} 字）`).toBeGreaterThanOrEqual(lecture.course === 'summer' ? 1000 : 1500);
      expect(detail.sections.filter((section) => section.key).length, `${lecture.id} 没有重难点`).toBeGreaterThanOrEqual(1);
      expect(detail.sections.filter((section) => section.example).length, `${lecture.id} 没有例子`).toBeGreaterThanOrEqual(1);
      for (const section of detail.sections) {
        expect(section.title.length, lecture.id).toBeGreaterThan(2);
        expect(section.paragraphs.length, `${lecture.id}/${section.title}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
