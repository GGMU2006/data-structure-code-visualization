export {};

export interface AppInfo {
  version: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  pythonReady: boolean;
  packaged: boolean;
}

import type { EngineRequest } from '@shared/engine';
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
  cancelEngine(reqId: string): Promise<void>;
  engineInfo(): Promise<{ available: boolean; python: boolean }>;
}

declare global {
  interface Window {
    codeverse?: CodeverseApi;
  }
}
