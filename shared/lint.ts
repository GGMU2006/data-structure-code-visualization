/** 渲染进程 ↔ 主进程的语法检查契约（不执行程序）。 */

import type { EngineFile } from './engine';

export interface LintDiagnostic {
  file: string;
  line: number;
  column?: number;
  endColumn?: number;
  message: string;
  hint?: string;
  severity?: 'error' | 'warning';
}

export interface LintRequest {
  language: 'c' | 'cpp' | 'python';
  files: EngineFile[];
  entry?: string;
}

export interface LintResult {
  diagnostics: LintDiagnostic[];
}
