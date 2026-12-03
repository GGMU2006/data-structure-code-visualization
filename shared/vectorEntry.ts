/**
 * 受支持 vector 代码的入口分类。
 *
 * 这是引擎 runC/lintC、编辑器能力提示、题库动画和讲义运行共用的唯一入口判断。
 * 分类只看“参与执行的文件”，并先屏蔽注释、字符串与预处理指令，避免它们改变执行路径。
 * 它不是完整 C++ 预处理/类型检查器；宏生成的 vector 类型仍可能被保守归类为 legacy。
 */

import { maskCppLiterals } from './cppLexical';

export type CppEntryKind = 'vector' | 'legacy' | 'mixed';

export interface VectorEntryFile {
  id: string;
  path: string;
  source: string;
}

export interface CppEntryClassification {
  kind: CppEntryKind;
  entryFile: string;
  /** 入口直接/间接 #include 触达且实际参与整理的文件 id。 */
  participatingFiles: string[];
  /** 发现的新 vector 类型（仅声明/构造形态）。 */
  vectorTypes: string[];
  /** 混合使用的旧 STL/复杂 C++ 特征。 */
  legacyFeatures: string[];
  /** 入口分类的诊断说明；mixed 时用于 UI/引擎提示。 */
  reason?: string;
}

function normPath(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0) stack.pop();
      continue;
    }
    stack.push(part);
  }
  return stack.join('/').toLowerCase();
}

function dirOf(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const index = normalized.lastIndexOf('/');
  return index >= 0 ? normalized.slice(0, index) : '';
}

function baseOf(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const index = normalized.lastIndexOf('/');
  return index >= 0 ? normalized.slice(index + 1) : normalized;
}

/**
 * 沿入口文件的本地 #include 收集参与文件。
 * 系统头、缺失头文件不进入；未参与的文件即使包含 vector 也不会影响入口。
 */
export function collectParticipatingFiles(files: VectorEntryFile[], entryId: string): VectorEntryFile[] {
  const entry = files.find((file) => file.id === entryId) ?? files[0];
  if (!entry) return [];
  const byPath = new Map<string, VectorEntryFile>();
  const byBase = new Map<string, VectorEntryFile[]>();
  for (const file of files) {
    const path = normPath(file.path);
    byPath.set(path, file);
    const base = baseOf(path);
    const list = byBase.get(base) ?? [];
    list.push(file);
    byBase.set(base, list);
  }
  const visited = new Set<string>();
  const result: VectorEntryFile[] = [];
  const visit = (file: VectorEntryFile): void => {
    if (visited.has(file.id)) return;
    visited.add(file.id);
    result.push(file);
    const lines = file.source.split(/\r?\n/);
    for (const line of lines) {
      const match = /^\s*#\s*include\s*"([^"]+)"/.exec(line);
      if (!match) continue;
      const rawTarget = match[1];
      const target = normPath(rawTarget);
      const relative = normPath(`${dirOf(file.path)}/${rawTarget}`);
      const next =
        byPath.get(target) ??
        byPath.get(relative) ??
        (byBase.get(baseOf(target))?.length === 1 ? byBase.get(baseOf(target))![0] : undefined);
      if (next) visit(next);
    }
  };
  visit(entry);
  return result;
}

function codeOnly(source: string): string {
  const masked = maskCppLiterals(source);
  return masked
    .split(/\r?\n/)
    .map((line) => (/^\s*#/.test(line) ? '' : line))
    .join('\n');
}

const VECTOR_TYPE = String.raw`(?:std\s*::\s*)?vector\s*<\s*(?:int|vector\s*<\s*int\s*>)\s*>`;
const VECTOR_TYPE_RE = new RegExp(VECTOR_TYPE, 'g');

function isVectorDeclarationOrConstruction(masked: string, end: number): boolean {
  const rest = masked.slice(end);
  // 声明：vector<int> a / vector<int>& a / vector<int> const a / vector<int>* p
  if (/^\s*(?:const\s+)?(?:[&*]\s*)?[A-Za-z_]\w*/.test(rest)) return true;
  // 表达式临时对象：vector<int>(n, 0) / vector<int>{1,2}
  return /^\s*[({]/.test(rest);
}

function removeSupportedTypes(masked: string): string {
  return masked.replace(new RegExp(VECTOR_TYPE, 'g'), (match) => ' '.repeat(match.length));
}

/**
 * 分类入口。mixed 表示同时出现受支持 vector 与旧 STL/复杂 C++；
 * 此时调用方必须明确拒绝动画执行，交由真实编译器或人工拆分，不能猜测选一条路径。
 */
export function classifyCppEntry(files: VectorEntryFile[], entryId: string): CppEntryClassification {
  const participating = collectParticipatingFiles(files, entryId);
  const entryFile = participating[0]?.id ?? entryId;
  if (participating.length === 0) {
    return {
      kind: 'legacy',
      entryFile,
      participatingFiles: [],
      vectorTypes: [],
      legacyFeatures: [],
    };
  }
  const code = participating.map((file) => codeOnly(file.source)).join('\n');
  const types: string[] = [];
  let hasSupportedDeclaration = false;
  for (const match of code.matchAll(VECTOR_TYPE_RE)) {
    const type = match[0].replace(/\s+/g, '');
    if (!types.includes(type)) types.push(type);
    if (isVectorDeclarationOrConstruction(code, (match.index ?? 0) + match[0].length)) {
      hasSupportedDeclaration = true;
    }
  }

  const withoutSupported = removeSupportedTypes(code);
  const hasUnsupportedVector = /\b(?:std\s*::\s*)?vector\s*</.test(withoutSupported);
  const legacyFeatures: string[] = [];
  const addFeature = (name: string) => {
    if (!legacyFeatures.includes(name)) legacyFeatures.push(name);
  };
  if (/\b(?:map|set|unordered_map|unordered_set|multiset|multi_map)\b/.test(withoutSupported)) addFeature('旧 STL 容器');
  if (/\b(?:queue|stack|deque|list|priority_queue|pair)\b/.test(withoutSupported)) addFeature('旧 STL 容器');
  if (/\b(?:string|wstring|u16string|u32string)\b/.test(withoutSupported)) addFeature('string');
  if (/\b(?:class|template|typename)\b/.test(withoutSupported)) addFeature('class/template');
  if (hasUnsupportedVector) addFeature('非受支持 vector 元素类型');

  if (hasSupportedDeclaration && (hasUnsupportedVector || legacyFeatures.length > 0)) {
    return {
      kind: 'mixed',
      entryFile,
      participatingFiles: participating.map((file) => file.id),
      vectorTypes: types,
      legacyFeatures,
      reason: `同一程序同时使用受支持 vector 与 ${legacyFeatures.join('、')}，当前不支持混合动画执行`,
    };
  }
  if (hasSupportedDeclaration) {
    return {
      kind: 'vector',
      entryFile,
      participatingFiles: participating.map((file) => file.id),
      vectorTypes: types,
      legacyFeatures,
    };
  }
  return {
    kind: 'legacy',
    entryFile,
    participatingFiles: participating.map((file) => file.id),
    vectorTypes: types,
    legacyFeatures,
  };
}
