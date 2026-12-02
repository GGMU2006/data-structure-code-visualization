import { describe, expect, it } from 'vitest';
import { LECTURES } from '@content/lectures/index';

describe('C11 例题级覆盖映射', () => {
  it('牛顿/switch 不再继承整讲二分查找动画，二分例题有显式映射', () => {
    const lecture = LECTURES.find((item) => item.id === 'prog-ch3-control-flow')!;
    const newton = lecture.examples.find((item) => item.title === '牛顿迭代求平方根')!;
    const binary = lecture.examples.find((item) => item.title === '二分查找的区间')!;
    const fallthrough = lecture.examples.find((item) => item.title === 'switch 穿透')!;
    expect(newton.algorithm).toBeUndefined();
    expect(fallthrough.algorithm).toBeUndefined();
    expect(binary.algorithm).toBe('search/binary-search');
  });
});
