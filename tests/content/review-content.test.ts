import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { ECNU728_SOLUTIONS } from '@content/problems/solutions-ecnu728';
import { detailFor } from '@content/lectures/details';

describe('C14-C16 内容修正', () => {
  it('C14 二次方程重根与非整数根', () => {
    const code = ECNU728_SOLUTIONS['eoj728-1023'].code;
    const run = (stdin: string) =>
      runC({ files: [{ id: 'main.cpp', path: 'main.cpp', source: code }], entry: 'main.cpp', stdin, language: 'cpp' }).output;
    expect(run('2 4 2')).toContain('-1.000000');
    expect(run('4 4 1')).toContain('-0.500000');
    expect(run('1 -3 2')).toContain('1.000000 2.000000');
  });

  it('C15 默认同步与关闭同步的说明正确', () => {
    const text = JSON.stringify(detailFor('summer-io'));
    expect(text).toContain('默认同步反而更安全');
    expect(text).not.toContain('混用 cin 和 scanf 而不关闭同步');
  });

  it('C16 扩展 Case2 不要求 Case3 正则条件', () => {
    const text = JSON.stringify(detailFor('algo-p4-1-solving-recurrences'));
    expect(text).toContain('扩展版 Case 2');
    expect(text).toContain('不需要 Case 3 的正则条件');
  });
});
