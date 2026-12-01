import { describe, expect, it } from 'vitest';
import { lintPython } from '@/editor/pythonLint';

describe('Python 静态语法检查', () => {
  it('合法代码没有标记', () => {
    expect(lintPython('def main():\n    print("hi")\n\nif __name__ == "__main__":\n    main()\n')).toEqual([]);
  });

  it('括号不匹配会报错', () => {
    const markers = lintPython('def main():\n    print((1 + 2)\n');
    expect(markers.some((marker) => marker.message.includes('括号'))).toBe(true);
  });

  it('冒号后缺少缩进会报错', () => {
    const markers = lintPython('if True:\nprint(1)\n');
    expect(markers.some((marker) => marker.message.includes('缩进'))).toBe(true);
  });

  it('字符串里的括号不会被误报', () => {
    expect(lintPython('s = "((("\nprint(s)\n')).toEqual([]);
  });
});
