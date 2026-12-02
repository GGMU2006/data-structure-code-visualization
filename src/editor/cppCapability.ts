import { maskCppLiterals } from '@shared/cppLexical';

export interface CppCapability {
  mode: 'animate' | 'real';
  reason?: string;
  features: string[];
}

export const CXX_ANIMATION_SUPPORT =
  '动画生成支持 C++ 教学子集：基本类型、数组、指针/引用、struct、函数/递归、bool/new/delete/nullptr、cin/cout、if/for/while；常见 string、vector、stack、queue、priority_queue（含最小堆）、set/set<string>、map/unordered_map、list 会先降级为数组再生成轨迹（容量约 128/256 项）。class、template、map<string,string>、unordered_set、multiset、deque 等复杂 STL 只能真实编译运行。';

/**
 * 动画能力分析：UI 徽章、编辑器运行路径、题库“本题动画”共用这一份判断。
 * 这是保守的源码特征判断，不冒充完整 C++ 类型检查。
 */
export function analyzeCppSource(source: string): CppCapability {
  const masked = maskCppLiterals(source);
  const features: string[] = [];
  const add = (name: string) => {
    if (!features.includes(name)) features.push(name);
  };
  if (/\bclass\s+[A-Za-z_]\w*/.test(masked)) add('class');
  if (/\btemplate\s*</.test(masked)) add('template');
  if (/\b(?:unordered_set|multiset|deque)\b/.test(masked)) add('复杂 STL 容器');
  if (/\b(?:vector|map|set|list|stack|queue)\s*<\s*(?:vector|map|set|list|pair)\b/.test(masked)) add('嵌套 STL 容器');
  if (/\bmap\s*<[^>]*,\s*string\b/.test(masked)) add('map<string,string>');
  if (/\bpriority_queue\s*<[^>]*greater/.test(masked)) add('priority_queue 自定义比较器');
  if (/\b(?:void|int|long long|double|float|char|bool|string)\s+[A-Za-z_]\w*\s*\([^)]*\bstring\s+[A-Za-z_]\w*\s*[,)]/.test(masked)) add('string 传值参数');
  if (/\b(?:LLONG_MAX|ULLONG_MAX|LONG_MAX|ULONG_MAX)\b/.test(masked)) add('64 位极限值');
  for (const match of masked.matchAll(/\b\d{16,}\b/g)) {
    try {
      const exact = BigInt(match[0]);
      if (exact > 2n ** 53n || exact < -(2n ** 53n)) {
        add('超出 2^53 的整数');
        break;
      }
    } catch {
      add('超出 2^53 的整数');
      break;
    }
  }
  if (features.length > 0) {
    return { mode: 'real', reason: `需要真实编译器：${features.join('、')}`, features };
  }
  return { mode: 'animate', features: [] };
}

export function needsRealCompiler(source: string): boolean {
  return analyzeCppSource(source).mode === 'real';
}
