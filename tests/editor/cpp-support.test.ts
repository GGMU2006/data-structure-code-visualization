import { describe, expect, it } from 'vitest';
import { CXX_ANIMATION_SUPPORT, needsRealCompiler } from '@/editor/cppSupport';

describe('C++ 编辑器能力边界', () => {
  it('可降级的 string/vector 不强制走真实编译器', () => {
    const normalize = `string normalize(const string& s, size_t start, size_t len) {
  if (len == 1 || len % 2 == 1) return s.substr(start, len);
  return normalize(s, start, len / 2);
}`;
    expect(needsRealCompiler(normalize)).toBe(false);
    expect(needsRealCompiler('vector<int> a;')).toBe(false);
    expect(needsRealCompiler('vector<string> a;')).toBe(false);
    expect(needsRealCompiler('class BankAccount { private: int x; };')).toBe(true);
  });

  it('普通 C++ 子集函数不会被误判', () => {
    expect(needsRealCompiler('int add(int a, int b) { return a + b; }')).toBe(false);
    expect(needsRealCompiler('int main() { int a[10]; for (int i=0;i<10;i++) a[i]=i; }')).toBe(false);
  });

  it('复杂 STL 明确走真实编译器', () => {
    expect(needsRealCompiler('unordered_set<int> x;')).toBe(true);
    expect(needsRealCompiler('deque<int> q;')).toBe(true);
    expect(needsRealCompiler('map<int,string> m;')).toBe(true);
    expect(needsRealCompiler('vector<vector<int>> g;')).toBe(false);
  });

  it('能力说明包含不支持项和替代路径', () => {
    expect(CXX_ANIMATION_SUPPORT).toContain('stack');
    expect(CXX_ANIMATION_SUPPORT).toContain('map');
    expect(CXX_ANIMATION_SUPPORT).toContain('真实编译');
  });
});
