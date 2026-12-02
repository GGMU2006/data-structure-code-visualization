/**
 * C++ 动画子集的边界：遇到 string/STL/class/template 时，编辑器应走真实 g++
 * 编译运行，而不是把解释器的“缺少类型说明符”当成用户代码的语法错误。
 */
export function needsRealCompiler(source: string): boolean {
  const stringByValue = /\b(?:void|int|long long|double|float|char|bool|string)\s+[A-Za-z_]\w*\s*\([^)]*\bstring\s+[A-Za-z_]\w*\s*[,)]/.test(source);
  return (
    stringByValue ||
    /\bclass\s+[A-Za-z_]\w*|\btemplate\s*</.test(source) ||
    /\b(?:unordered_set|multiset|deque|priority_queue\s*<[^>]*greater)/.test(source) ||
    /\b(?:vector|map|set|list|stack|queue)\s*<\s*(?:vector|map|set|list|pair)\b/.test(source) ||
    /\bmap\s*<[^>]*,\s*string\b/.test(source)
  );
}

export const CXX_ANIMATION_SUPPORT =
  '动画生成支持 C++ 教学子集：基本类型、数组、指针/引用、struct、函数/递归、bool/new/delete/nullptr、cin/cout、if/for/while；常见 string、vector、stack、queue、priority_queue（含最小堆）、set/set<string>、map/unordered_map、list 会先降级为数组再生成轨迹（容量约 128/256 项）。class、template、map<string,string>、unordered_set、multiset、deque 等复杂 STL 只能真实编译运行。';
