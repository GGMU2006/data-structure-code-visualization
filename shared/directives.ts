/**
 * 源码指令注释解析。
 *
 * 支持两种注释前缀：C/C++ 的 `//` 与 Python 的 `#`。
 *
 *   // @note 比较 A[j] 与 A[min]
 *   // @focus i, j, A[min]
 *   // @kind compare
 *   // @panel A kind=array label=数组A
 *
 * 规则：
 * - 指令写在同一行的代码尾部时，直接挂在当前行；
 * - 指令独占一个注释行时，挂到下一条“代码行”上（可以连续写多行 @note/@focus/@kind，合并到同一行）；
 * - 文件末尾悬空的指令挂到最后一行，保证 @panel 不会丢。
 *
 * 指令与语言无关，因此同一套讲解能同时用于 C 与 Python 示例；
 * 自定义用户代码也可以直接写这些注释获得更好的动画效果。
 */

import type { ExplainKind } from './trace';
import type { PanelKind } from './scene';

export interface PanelDecl {
  id: string;
  kind: PanelKind;
  label?: string;
  options: Record<string, string>;
}

export interface LineDirective {
  note?: string;
  focus?: string[];
  kind?: ExplainKind;
  panels: PanelDecl[];
}

export type DirectiveMap = Map<number, LineDirective>;

const DIRECTIVE_RE = /(?:\/\/|#)\s*@([a-zA-Z]+)\s*(.*)$/;

const EXPLAIN_KINDS: readonly ExplainKind[] = ['compare', 'swap', 'write', 'visit', 'select', 'prune', 'answer'];

const PANEL_KINDS: readonly PanelKind[] = [
  'array',
  'matrix',
  'list',
  'tree',
  'treeArray',
  'graphMatrix',
  'graphEdges',
  'stackQueue',
  'hashChaining',
  'interval',
  'forest',
  'frames',
  'stairs',
  'houses',
  'vars',
];

function splitFocus(raw: string): string[] {
  return raw
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePanel(raw: string): PanelDecl | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const [id, ...tokens] = trimmed.split(/\s+/);
  if (!id) return null;
  const options: Record<string, string> = {};
  let kind: PanelKind = 'array';
  let label: string | undefined;
  let lastKey: string | null = null;

  for (const token of tokens) {
    const eq = token.indexOf('=');
    if (eq > 0) {
      const key = token.slice(0, eq);
      let value = token.slice(eq + 1);
      lastKey = key;
      if (key === 'kind') {
        if ((PANEL_KINDS as readonly string[]).includes(value)) kind = value as PanelKind;
        continue;
      }
      if (key === 'label') {
        value = stripQuotes(value);
        label = value;
        continue;
      }
      options[key] = stripQuotes(value);
    } else if (lastKey === 'label' && label !== undefined) {
      // label= 的值允许带空格：把后续不带 '=' 的片段并回 label
      label = `${label} ${stripQuotes(token)}`;
    }
  }
  return { id, kind, label, options };
}

function stripQuotes(value: string): string {
  return value.replace(/^["']|["']$/g, '');
}

function mergeInto(target: LineDirective, addition: Partial<LineDirective>): void {
  if (addition.note) target.note = addition.note;
  if (addition.focus?.length) target.focus = [...(target.focus ?? []), ...addition.focus];
  if (addition.kind) target.kind = addition.kind;
  if (addition.panels?.length) target.panels.push(...addition.panels);
}

function parseOne(match: RegExpExecArray): Partial<LineDirective> | null {
  const name = (match[1] ?? '').toLowerCase();
  const rest = match[2] ?? '';
  switch (name) {
    case 'note':
      return rest.trim() ? { note: rest.trim() } : null;
    case 'focus': {
      const focus = splitFocus(rest);
      return focus.length ? { focus } : null;
    }
    case 'kind': {
      const value = rest.trim().toLowerCase();
      return (EXPLAIN_KINDS as readonly string[]).includes(value) ? { kind: value as ExplainKind } : null;
    }
    case 'panel': {
      const panel = parsePanel(rest);
      return panel ? { panels: [panel] } : null;
    }
    default:
      return null;
  }
}

function isCommentOnly(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('/*') || trimmed.startsWith('*');
}

/** 解析单个文件源码中的指令注释，键为 1-based 行号（指令最终挂到的代码行） */
export function parseDirectives(source: string): DirectiveMap {
  const map: DirectiveMap = new Map();
  const lines = source.split(/\r?\n/);
  let pending: LineDirective | null = null;

  const flush = (lineNo: number) => {
    if (!pending) return;
    const entry = map.get(lineNo) ?? { panels: [] };
    mergeInto(entry, pending);
    map.set(lineNo, entry);
    pending = null;
  };

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    const match = DIRECTIVE_RE.exec(line);
    const parsed = match ? parseOne(match) : null;
    if (parsed) {
      if (isCommentOnly(line)) {
        const entry: LineDirective = { panels: [] };
        mergeInto(entry, parsed);
        pending = pending ? (mergeInto(pending, parsed), pending) : entry;
      } else {
        const entry = map.get(lineNo) ?? { panels: [] };
        mergeInto(entry, parsed);
        map.set(lineNo, entry);
      }
      return;
    }
    if (isCommentOnly(line) || line.trim() === '') return;
    flush(lineNo);
  });

  if (pending) flush(lines.length);
  return map;
}

/** 合并多个文件的指令（引擎侧按文件分别解析后按步所在文件查找） */
export function mergeDirectives(files: Array<{ id: string; source: string }>): Map<string, DirectiveMap> {
  const merged = new Map<string, DirectiveMap>();
  for (const file of files) merged.set(file.id, parseDirectives(file.source));
  return merged;
}

/** 收集一个文件里声明过的面板（按首次出现顺序、id 去重）。 */
export function collectPanels(map: DirectiveMap): PanelDecl[] {
  const seen = new Set<string>();
  const panels: PanelDecl[] = [];
  for (const directive of map.values()) {
    for (const panel of directive.panels) {
      if (seen.has(panel.id)) continue;
      seen.add(panel.id);
      panels.push(panel);
    }
  }
  return panels;
}
