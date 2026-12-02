import { contextBridge, ipcRenderer } from 'electron';
import type { EngineRequest } from '../shared/engine';
import type { CompileRequest, CompileResult } from '../shared/compile';
import type { LintRequest, LintResult } from '../shared/lint';
import type { Trace } from '../shared/trace';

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

const api = {
  platform: process.platform as string,
  minimize: (): void => ipcRenderer.send('win:minimize'),
  toggleMaximize: (): void => ipcRenderer.send('win:maximize-toggle'),
  close: (): void => ipcRenderer.send('win:close'),
  isMaximized: (): Promise<boolean> => ipcRenderer.invoke('win:is-maximized'),
  onMaximizedChange: (callback: (maximized: boolean) => void): (() => void) => {
    const handler = (_event: unknown, maximized: boolean) => callback(maximized);
    ipcRenderer.on('win:maximized-change', handler);
    return () => ipcRenderer.removeListener('win:maximized-change', handler);
  },
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open-external', url),
  appInfo: (): Promise<AppInfo> => ipcRenderer.invoke('app:info'),
  runEngine: (request: EngineRequest): Promise<Trace> => ipcRenderer.invoke('engine:run', request),
  lintEngine: (request: LintRequest): Promise<LintResult> => ipcRenderer.invoke('engine:lint', request),
  compileCpp: (request: CompileRequest): Promise<CompileResult> => ipcRenderer.invoke('engine:compile', request),
  cancelEngine: (reqId: string): Promise<void> => ipcRenderer.invoke('engine:cancel', reqId),
  engineInfo: (): Promise<{ available: boolean; python: boolean; cxx?: boolean }> => ipcRenderer.invoke('engine:info'),
};

contextBridge.exposeInMainWorld('codeverse', api);

export type CodeverseApi = typeof api;
