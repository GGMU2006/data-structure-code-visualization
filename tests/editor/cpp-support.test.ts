import { describe, expect, it } from 'vitest';
import { CXX_ANIMATION_SUPPORT, needsRealCompiler } from '@/editor/cppSupport';

describe('C++ 编辑器能力边界', () => {
  it('STL/string/class/template 识别为需要真实编译器', () => {
    const normalize = `string normalize(const string& s, size_t start, size_t len) {
  if (len == 1 || len % 2 == 1) return s.substr(start, len);
  size_t half = len / 2;
  string left = normalize(s, start, half);
  string right = normalize(s, start + half, half);
  if (left < right) swap(left, right);
  return left + right;
}`;
    expect(needsRealCompiler(normalize)).toBe(true);
    expect(needsRealCompiler('vector<int> a;')).toBe(true);
    expect(needsRealCompiler('class BankAccount { private: int x; };')).toBe(true);
  });

  it('普通 C++ 子集函数不会被误判', () => {
    expect(needsRealCompiler('int add(int a, int b) { return a + b; }')).toBe(false);
    expect(needsRealCompiler('int main() { int a[10]; for (int i=0;i<10;i++) a[i]=i; }')).toBe(false);
  });

  it('能力说明包含不支持项和替代路径', () => {
    expect(CXX_ANIMATION_SUPPORT).toContain('STL');
    expect(CXX_ANIMATION_SUPPORT).toContain('string');
    expect(CXX_ANIMATION_SUPPORT).toContain('真实编译');
  });
});
