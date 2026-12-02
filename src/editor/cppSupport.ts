/**
 * C++ 动画子集的边界：遇到 string/STL/class/template 时，编辑器应走真实 g++
 * 编译运行，而不是把解释器的“缺少类型说明符”当成用户代码的语法错误。
 */
export function needsRealCompiler(source: string): boolean {
  return /\bvector\s*<\s*string\b|\bclass\s+[A-Za-z_]\w*|\btemplate\s*</.test(source);
}

export const CXX_ANIMATION_SUPPORT =
  '动画生成支持 C++ 教学子集：基本类型、数组、指针/引用、struct、函数/递归、bool/new/delete/nullptr、cin/cout、if/for/while；常见 string 与 vector<int/long long> 会先降级为数组再生成轨迹。vector<string>、class、template 只能真实编译运行。';
