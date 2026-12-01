/**
 * 源码指令注释解析。
 *
 * 支持两种注释前缀：C/C++ 的 `//` 与 Python 的 `#`。
 *
 *   // @note 比较 A[j] 与 A[min]
 *   // @focus i, j, A[min]
 *   // @kind compare
 *   // @panel A kind=array label=数组A
 *   // @panel dp kind=matrix label=dp 表 deps=up,left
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

const DIRECTIVE_RE = /(?:^|\s)(?:\/\/|#)\s*@([a-zA-Z]+)\s*(.*)$/;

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
];

function splitFocus(raw: string): string[] {
  return raw
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePanel(raw: string): PanelDecl | null {
  const parts = raw.trim().split(/\s+/);
  const id = parts.shift();
  if (!id) return null;
  const options: Record<string, string> = {};
  let kind: PanelKind = 'array';
  let label: string | undefined;
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === 'kind') {
      if ((PANEL_KINDS as readonly string[]).includes(value)) kind = value as PanelKind;
    } else if (key === 'label') {
      label = value;
    } else {
      options[key] = value;
    }
  }
  return { id, kind, label, options };
}

/** 解析单个文件源码中的指令注释，键为 1-based 行号 */
export function parseDirectives(source: string): DirectiveMap {
  const map: DirectiveMap = new Map();
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const match = DIRECTIVE_RE.exec(line);
    if (!match) return;
    const name = match[1].toLowerCase();
    const rest = match[2] ?? '';
    const lineNo = index + 1;
    const entry = map.get(lineNo) ?? { panels: [] };
    switch (name) {
      case 'note':
        if (rest.trim()) entry.note = rest.trim();
        break;
      case 'focus':
        entry.focus = splitFocus(rest);
        break;
      case 'kind': {
        const value = rest.trim().toLowerCase();
        if ((EXPLAIN_KINDS as readonly string[]).includes(value)) entry.kind = value as ExplainKind;
        break;
      }
      case 'panel': {
        const panel = parsePanel(rest);
        if (panel) entry.panels.push(panel);
        break;
      }
      default:
        break;
    }
    if (entry.note || entry.focus?.length || entry.kind || entry.panels.length) {
      map.set(lineNo, entry);
    }
  });
  return map;
}

/** 合并多个文件的指令（引擎侧按文件分别解析后按步所在文件查找） */
export function mergeDirectives(files: Array<{ id: string; source: string }>): Map<string, DirectiveMap> {
  const merged = new Map<string, DirectiveMap>();
  for (const file of files) merged.set(file.id, parseDirectives(file.source));
  return merged;
}
