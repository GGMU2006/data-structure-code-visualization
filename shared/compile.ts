/** 真实 C++ 编译器（g++）的请求/响应契约：只编译/运行，不生成动画。 */

import type { EngineFile } from './engine';

export interface CompileRequest {
  files: EngineFile[];
  entry: string;
  stdin?: string;
  /** check=只做语法检查；run=编译并运行 */
  mode: 'check' | 'run';
  /** 调用方生成，用于取消（同一次编译运行复用） */
  reqId?: string;
}

export interface CompileDiagnostic {
  file: string;
  line: number;
  column: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface CompileResult {
  ok: boolean;
  compiler: string;
  diagnostics: CompileDiagnostic[];
  /** 运行输出（stdout + stderr），check 模式为空 */
  output: string;
  /** 编译器不存在等基础设施错误 */
  error?: string;
}
