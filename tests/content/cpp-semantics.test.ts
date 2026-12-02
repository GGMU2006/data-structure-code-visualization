import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { LECTURE_DETAILS } from '@content/lectures/details';

function gxxAvailable(): boolean {
  try {
    return spawnSync('g++', ['--version'], { encoding: 'utf8' }).status === 0;
  } catch {
    return false;
  }
}

describe('C++ 语义纠错', () => {
  it('operator[] 返回 int 时 vec[buf]++ 是编译错误', () => {
    if (!gxxAvailable()) return;
    const result = spawnSync('g++', ['-std=c++17', '-fsyntax-only', '-x', 'c++', '-'], {
      input: 'int value(){return 0;} int main(){value()++;}\n',
      encoding: 'utf8',
    });
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}`).toMatch(/lvalue required|increment/i);
  });

  it('精读正文不再把未定义行为写成固定结果', () => {
    const progA = Object.values(LECTURE_DETAILS).filter((detail) => detail.id.startsWith('prog-'));
    const text = progA.flatMap((detail) => detail.sections.flatMap((section) => [section.paragraphs.join(''), section.example ?? '', section.tip ?? ''])).join('\n');
    expect(text).toContain('有符号整数溢出');
    expect(text).toContain('未定义行为');
    expect(text).toContain('分配形式与释放形式不匹配');
    expect(text).toContain('这是未定义行为，不能承诺');
    expect(text).toContain('不能通过编译');
    expect(text).not.toContain('输出全是 0');
  });
});
