/**
 * C++ 动画子集的边界：遇到 string/STL/class/template 时，编辑器应走真实 g++
 * 编译运行，而不是把解释器的“缺少类型说明符”当成用户代码的语法错误。
 */
export function needsRealCompiler(source: string): boolean {
  return /\b(?:std::)?string\b|\b(?:vector|map|set|unordered_map|unordered_set|queue|stack|deque|pair|tuple)\s*<|\bclass\s+[A-Za-z_]\w*|\btemplate\s*</.test(source);
}

export const CXX_ANIMATION_SUPPORT =
  '动画生成仅支持 C++ 教学子集：基本类型、数组、指针/引用、struct、函数/递归、bool/new/delete/nullptr、cin/cout、if/for/while。STL 容器、string、class、template 只能真实编译运行，不能生成逐行动画。';
