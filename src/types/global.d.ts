export {};

export interface AppInfo {
  version: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  pythonReady: boolean;
  cxxReady?: boolean;
  packaged: boolean;
}

import type { EngineRequest } from '@shared/engine';
import type { CompileRequest, CompileResult } from '@shared/compile';
import type { LintRequest, LintResult } from '@shared/lint';
import type { Trace } from '@shared/trace';

export interface CodeverseApi {
  platform: string;
  minimize(): void;
  toggleMaximize(): void;
  close(): void;
  isMaximized(): Promise<boolean>;
  onMaximizedChange(callback: (maximized: boolean) => void): () => void;
  openExternal(url: string): Promise<void>;
  appInfo(): Promise<AppInfo>;
  runEngine(request: EngineRequest): Promise<Trace>;
  lintEngine(request: LintRequest): Promise<LintResult>;
  compileCpp(request: CompileRequest): Promise<CompileResult>;
  cancelEngine(reqId: string): Promise<void>;
  engineInfo(): Promise<{ available: boolean; python: boolean; cxx?: boolean }>;
}

declare global {
  interface Window {
    codeverse?: CodeverseApi;
  }
}
