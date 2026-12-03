import { maskCppLiterals } from '@shared/cppLexical';
import { classifyCppEntry, type CppEntryKind, type VectorEntryFile } from '@shared/vectorEntry';

export interface CppCapability {
  mode: 'animate' | 'real';
  reason?: string;
  features: string[];
  /** 与引擎共用的入口分类；旧单文件分析可能没有该字段。 */
  entryKind?: CppEntryKind;
  /** 静态分类无法确定的预处理范围。 */
  limitations?: string[];
}

export const CXX_ANIMATION_SUPPORT =
  '动画生成支持 C++ 教学子集：基本类型、数组、指针/引用、struct、函数/递归、bool/new/delete/nullptr、cin/cout、if/for/while；常见 string、stack、queue、priority_queue（含最小堆）、set/set<string>、map/unordered_map、list 会先降级为数组再生成轨迹（容量约 128/256 项）；vector<int> / vector<vector<int>> 走专用受限运行时可生成数组/矩阵轨迹。新 vector 与旧 STL/string 混用会明确改走真实编译，不猜测动画路径。class、template、map<string,string>、unordered_set、multiset、deque 等复杂 STL 只能真实编译运行。';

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
  if (/\b(?:class|template)\b/.test(masked)) add('class/template');
  if (/\bmap\s*<[^>]*,\s*string\b/.test(masked)) add('map<string,string>');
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

/**
 * 项目级能力分析：入口、参与文件、注释/字符串分类与引擎共用同一套判断。
 * mixed 明确走真实编译，不猜测执行其中一条动画路径。
 */
export function analyzeCppProject(files: VectorEntryFile[], entry: string | undefined): CppCapability {
  const entryId = entry && files.some((file) => file.id === entry) ? entry : (files[0]?.id ?? 'main.cpp');
  const classification = classifyCppEntry(files, entryId);
  if (classification.kind === 'mixed') {
    return {
      mode: 'real',
      entryKind: 'mixed',
      features: classification.legacyFeatures,
      limitations: classification.limitations,
      reason: `${classification.reason ?? '同一程序混合使用了新 vector 与旧 STL'}；请用真实编译运行或拆分代码。`,
    };
  }
  if (classification.kind === 'vector') {
    return { mode: 'animate', entryKind: 'vector', features: [], limitations: classification.limitations };
  }
  const byId = new Map(files.map((file) => [file.id, file]));
  const source = classification.participatingFiles.map((id) => byId.get(id)?.source ?? '').join('\n');
  const legacy = analyzeCppSource(source);
  return { ...legacy, entryKind: 'legacy', limitations: classification.limitations };
}
