/**
 * 受支持 vector 代码的入口分类。
 *
 * 这是引擎 runC/lintC、编辑器能力提示、题库动画和讲义运行共用的唯一入口判断。
 * 分类只看“参与执行的文件”，并先屏蔽注释、字符串与预处理指令，避免它们改变执行路径。
 * 它不是完整 C++ 预处理/类型检查器；宏、条件编译和无法解析的本地 include 会在
 * limitations 中明确标出，不能把保守分类当成完整语义。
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
  /** 无法从静态源码确定的预处理范围。 */
  limitations: string[];
  /** 入口分类的诊断说明；mixed 时用于 UI/引擎提示。 */
  reason?: string;
}

interface Token {
  value: string;
  kind: 'id' | 'num' | 'punct' | 'other';
  start: number;
  end: number;
}

const MULTI_PUNCT = ['::', '->', '++', '--', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='];
const LEGACY_TEMPLATE_NAMES = new Set([
  'map',
  'set',
  'unordered_map',
  'unordered_set',
  'multiset',
  'multi_map',
  'queue',
  'stack',
  'deque',
  'list',
  'priority_queue',
  'pair',
]);
const LEGACY_STRING_NAMES = new Set(['string', 'wstring', 'u16string', 'u32string']);
const LEGACY_KEYWORDS = new Set(['class', 'template', 'typename']);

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

function collectIncludeTargets(file: VectorEntryFile, limitations: string[]): string[] {
  const rawLines = file.source.split(/\r?\n/);
  const maskedLines = maskCppLiterals(file.source).split(/\r?\n/);
  const targets: string[] = [];
  for (let line = 0; line < rawLines.length; line += 1) {
    const raw = rawLines[line];
    const masked = maskedLines[line] ?? '';
    const match = /#\s*include\s*"([^"]+)"/.exec(raw);
    if (!match) continue;
    const hashIndex = match.index;
    // 保留原始位置检查：块注释/行注释中的 #include 在 masked 中变成空格。
    if (masked[hashIndex] !== '#' || !/^#\s*include\b/.test(masked.slice(hashIndex))) {
      continue;
    }
    targets.push(match[1]);
  }
  if (/#\s*(?:if|ifdef|ifndef|define|elif)\b/.test(rawLines.join('\n'))) {
    limitations.push('含条件编译或宏，参与文件按静态 include 收集');
  }
  return targets;
}

/**
 * 沿入口文件的本地 #include 收集参与文件。
 * 解析顺序与实际预处理一致：完整路径、相对当前文件、唯一/首个 basename。
 * 系统头、缺失头文件不进入；未参与文件即使含 vector 也不影响入口。
 */
export function collectParticipatingFiles(
  files: VectorEntryFile[],
  entryId: string,
  limitations: string[] = [],
): VectorEntryFile[] {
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
    for (const rawTarget of collectIncludeTargets(file, limitations)) {
      const target = normPath(rawTarget);
      const relative = normPath(`${dirOf(file.path)}/${rawTarget}`);
      const next = byPath.get(target) ?? byPath.get(relative) ?? byBase.get(baseOf(target))?.[0];
      if (!next) {
        limitations.push(`未解析的本地 include: ${rawTarget}`);
        continue;
      }
      visit(next);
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

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < text.length && /[A-Za-z0-9_]/.test(text[i])) i += 1;
      tokens.push({ value: text.slice(start, i), kind: 'id', start, end: i });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < text.length && /[A-Za-z0-9_.]/.test(text[i])) i += 1;
      tokens.push({ value: text.slice(start, i), kind: 'num', start, end: i });
      continue;
    }
    const multi = MULTI_PUNCT.find((item) => text.startsWith(item, i));
    if (multi) {
      tokens.push({ value: multi, kind: 'punct', start: i, end: i + multi.length });
      i += multi.length;
      continue;
    }
    tokens.push({ value: ch, kind: 'punct', start: i, end: i + 1 });
    i += 1;
  }
  return tokens;
}

interface ParsedName {
  name: string;
  next: number;
  start: number;
}

function parseQualifiedName(tokens: Token[], index: number): ParsedName | null {
  let i = index;
  if (tokens[i]?.value === 'std' && tokens[i + 1]?.value === '::') i += 2;
  else if (tokens[i]?.value === '::') i += 1;
  if (tokens[i]?.kind !== 'id') return null;
  return { name: tokens[i].value, next: i + 1, start: index };
}

function parseTemplateEnd(tokens: Token[], open: number): number {
  if (tokens[open]?.value !== '<') return -1;
  let depth = 0;
  for (let i = open; i < tokens.length; i += 1) {
    if (tokens[i].value === '<') depth += 1;
    else if (tokens[i].value === '>') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

interface ParsedVector {
  end: number;
  depth: number;
  supported: boolean;
  text: string;
}

function parseVectorType(tokens: Token[], index: number): ParsedVector | null {
  const qualified = parseQualifiedName(tokens, index);
  if (!qualified || qualified.name !== 'vector') return null;
  const open = qualified.next;
  if (tokens[open]?.value !== '<') return null;
  const elementStart = open + 1;
  let depth = 1;
  if (tokens[elementStart]?.value === 'int') {
    depth = 1;
  } else {
    const inner = parseVectorType(tokens, elementStart);
    if (inner && tokens[inner.end]?.value === '>') {
      depth = inner.depth + 1;
    } else {
      const end = parseTemplateEnd(tokens, open);
      if (end < 0) return null;
      const text = tokens
        .slice(index, end)
        .map((token) => token.value)
        .join('');
      return { end, depth: 3, supported: false, text };
    }
  }
  const end = tokens[elementStart]?.value === 'int' ? parseTemplateEnd(tokens, open) : (() => {
    const inner = parseVectorType(tokens, elementStart);
    return inner && tokens[inner.end]?.value === '>' ? inner.end + 1 : -1;
  })();
  if (end < 0) return null;
  const text = tokens
    .slice(index, end)
    .map((token) => token.value)
    .join('');
  const supported = depth <= 2 && (depth === 1 || (() => {
    const inner = parseVectorType(tokens, elementStart);
    return Boolean(inner?.supported);
  })());
  return { end, depth, supported, text };
}

function isTypeDeclarationContext(tokens: Token[], index: number): boolean {
  let i = index;
  while (tokens[i]?.value === 'const' || tokens[i]?.value === 'volatile') i += 1;
  const token = tokens[i];
  if (!token) return false;
  return token.kind === 'id' || token.value === '&' || token.value === '*' || token.value === '(' || token.value === '{' || token.value === '[';
}

interface ParsedLegacy {
  end: number;
  feature: string;
}

function isStringTypeDeclarationContext(tokens: Token[], index: number): boolean {
  let i = index;
  while (tokens[i]?.value === 'const' || tokens[i]?.value === 'volatile') i += 1;
  const token = tokens[i];
  if (!token) return false;
  return token.kind === 'id' || token.value === '&' || token.value === '*' || token.value === '[' || token.value === '{';
}

function parseLegacyType(tokens: Token[], index: number): ParsedLegacy | null {
  const qualified = parseQualifiedName(tokens, index);
  if (!qualified) return null;
  if (LEGACY_STRING_NAMES.has(qualified.name)) {
    return isStringTypeDeclarationContext(tokens, qualified.next)
      ? { end: qualified.next, feature: 'string' }
      : null;
  }
  if (!LEGACY_TEMPLATE_NAMES.has(qualified.name)) return null;
  if (tokens[qualified.next]?.value !== '<') return null;
  const end = parseTemplateEnd(tokens, qualified.next);
  return end < 0 ? null : { end, feature: '旧 STL 容器' };
}

/**
 * 分类入口。mixed 表示同时出现受支持 vector 与旧 STL/复杂 C++；
 * 此时调用方必须明确拒绝动画执行，交由真实编译器或人工拆分，不能猜测选一条路径。
 */
export function classifyCppEntry(files: VectorEntryFile[], entryId: string): CppEntryClassification {
  const limitations: string[] = [];
  const participating = collectParticipatingFiles(files, entryId, limitations);
  const entryFile = participating[0]?.id ?? entryId;
  if (participating.length === 0) {
    return {
      kind: 'legacy',
      entryFile,
      participatingFiles: [],
      vectorTypes: [],
      legacyFeatures: [],
      limitations,
    };
  }
  const tokens = tokenize(participating.map((file) => codeOnly(file.source)).join('\n'));
  const types: string[] = [];
  let hasSupportedDeclaration = false;
  let hasUnsupportedVector = false;
  const legacyFeatures: string[] = [];
  const addFeature = (name: string) => {
    if (!legacyFeatures.includes(name)) legacyFeatures.push(name);
  };

  for (let i = 0; i < tokens.length; ) {
    const token = tokens[i];
    if (token.kind === 'id' && LEGACY_KEYWORDS.has(token.value)) {
      addFeature(token.value === 'class' ? 'class' : 'class/template');
      i += 1;
      continue;
    }
    const vectorType = parseVectorType(tokens, i);
    if (vectorType) {
      if (!types.includes(vectorType.text)) types.push(vectorType.text);
      if (!vectorType.supported) hasUnsupportedVector = true;
      else if (isTypeDeclarationContext(tokens, vectorType.end)) hasSupportedDeclaration = true;
      i = vectorType.end;
      continue;
    }
    const legacyType = parseLegacyType(tokens, i);
    if (legacyType) {
      addFeature(legacyType.feature);
      i = legacyType.end;
      continue;
    }
    i += 1;
  }

  if (hasUnsupportedVector) addFeature('非受支持 vector 元素类型');
  if (hasSupportedDeclaration && (hasUnsupportedVector || legacyFeatures.length > 0)) {
    return {
      kind: 'mixed',
      entryFile,
      participatingFiles: participating.map((file) => file.id),
      vectorTypes: types,
      legacyFeatures,
      limitations,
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
      limitations,
    };
  }
  return {
    kind: 'legacy',
    entryFile,
    participatingFiles: participating.map((file) => file.id),
    vectorTypes: types,
    legacyFeatures,
    limitations,
  };
}
